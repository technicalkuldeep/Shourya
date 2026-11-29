"use server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { requireAdministrator } from "@/lib/auth/guards"
import { id, https, normalizeName, title, dateKey } from "@/lib/preparation/rules"
import { preparationStore, requireReference, sharedOwner, newId } from "@/services/preparation/store"
import { parseActivities } from "@/services/preparation/catalogue"
import type { Activity } from "@/lib/preparation/rules"

const linkTypes = ["YouTube video", "Notes", "Practice sheet", "Testbook", "Journey Extraordinary"] as const

export async function simpleCatalogAction(_: string, form: FormData) {
  await requireAdministrator()
  try {
    const db = await preparationStore()
    await db.init()
    const owner = sharedOwner
    const operation = form.get("operation")
    if (operation === "chapter") {
      const subject = (await requireReference("subject", id.parse(form.get("subject")))).id
      const chapterId = form.get("id")
      if (chapterId && form.has("archive")) {
        await db.updateOne({ owner, kind: "chapter", id: id.parse(chapterId), "data.subject": subject }, { $set: { archived: form.get("archive") === "yes" }, $inc: { revision: 1 } })
      } else {
        const name = title.parse(form.get("name"))
        const key = normalizeName(name)
        const order = z.coerce.number().int().min(0).max(1000000).parse(form.get("order"))
        const template = form.get("template")
        if (template) await requireReference("template", id.parse(template))
        if (chapterId) {
          const revision = z.coerce.number().int().positive().parse(form.get("revision"))
          const updated = await db.updateOne({ owner, kind: "chapter", id: id.parse(chapterId), "data.subject": subject, revision },
            { $set: { name, key, order, "data.template": String(template ?? "") }, $inc: { revision: 1 } })
          if (!updated.matchedCount) throw new Error("This chapter changed. Reload and try again.")
        } else await db.create({ owner, kind: "chapter", id: newId(), parent: subject, scope: subject, key, name, order, data: { subject, template: String(template ?? "") } })
      }
    } else if (operation === "resource") {
      const subject = (await requireReference("subject", id.parse(form.get("subject")))).id
      const chapter = form.get("chapter") ? (await requireReference("chapter", id.parse(form.get("chapter")))).id : ""
      if (chapter && (await requireReference("chapter", chapter)).data.subject !== subject) throw new Error("Choose a chapter in this subject.")
      const scope = chapter || subject
      const resourceId = form.get("id")
      const filter = resourceId ? { owner, kind: "shared", id: id.parse(resourceId), chapter, ...(chapter ? {} : { "data.subject": subject }) } : null
      if (filter && form.has("archive")) {
        await db.updateOne(filter, { $set: { archived: true }, $inc: { revision: 1 } })
      } else {
        const resourceType = z.enum(linkTypes).parse(form.get("resourceType"))
        const url = https.parse(form.get("url"))
        const parsed = new URL(url)
        if (parsed.username || parsed.password) throw new Error("Enter a public HTTPS link without embedded credentials.")
        const timestamp = resourceType === "YouTube video" ? z.coerce.number().int().min(0).max(86400).parse(form.get("timestamp") || 0) : 0
        const name = form.get("name") ? title.parse(form.get("name")) : resourceType
        const data = { subject, resourceType, url, timestamp }
        if (filter) {
          const revision = z.coerce.number().int().positive().parse(form.get("revision"))
          const result = await db.updateOne({ ...filter, revision }, { $set: Object.fromEntries(Object.entries(data).map(([key, value]) => ["data." + key, value]).concat([["name", name]])), $inc: { revision: 1 } })
          if (!result.matchedCount) throw new Error("This link changed. Reload and try again.")
        } else {
          const match = { owner, kind: "shared", scope, chapter, "data.resourceType": resourceType, "data.url": url }
          await db.updateOne(match, { $setOnInsert: { id: newId(), key: newId(), parent: scope, name, "data.subject": subject, "data.timestamp": timestamp } }, { upsert: true })
        }
      }
    } else if (operation === "preferences") {
      const exam = await requireReference("exam", id.parse(form.get("exam")))
      const subject = id.parse(form.get("subject"))
      if (!Array.isArray(exam.data.subjects) || !exam.data.subjects.includes(subject)) throw new Error("Choose a subject in this exam.")
      const priority = z.enum(["Low", "Medium", "High"]).parse(form.get("priority"))
      const weight = z.coerce.number().min(0).max(100).parse(form.get("weight"))
      const historical = form.get("historical") ? z.coerce.number().min(0).max(100).parse(form.get("historical")) : null
      const source = historical === null ? "" : https.parse(form.get("source"))
      await db.updateOne({ id: exam.id, owner, kind: "exam" }, { $set: { ["data.preferences." + subject]: { priority, weight, historical, source } }, $inc: { revision: 1 } })
    } else if (operation === "chapter-preference") {
      const chapter = await requireReference("chapter", id.parse(form.get("chapter")))
      const exam = await requireReference("exam", id.parse(form.get("exam")))
      if (!Array.isArray(exam.data.subjects) || !exam.data.subjects.includes(chapter.data.subject)) throw new Error("Choose an examination that includes this subject.")
      const priority = z.coerce.number().int().min(0).max(3).parse(form.get("priority"))
      const archived = form.get("mapped") !== "yes"
      const match = { owner, kind: "mapping", scope: exam.id + ":", key: chapter.id }
      await db.updateOne(match, {
        $set: { archived, "data.priority": priority },
        $setOnInsert: { id: newId(), chapter: chapter.id, parent: exam.id, name: chapter.name, "data.exam": exam.id, "data.chapter": chapter.id, "data.variant": "" },
        $inc: { revision: 1 },
      }, { upsert: !archived })
    } else if (operation === "session") {
      const session = await requireReference("exam-session", id.parse(form.get("id")))
      const date = (key: string) => form.get(key) ? dateKey.parse(form.get(key)) : ""
      const reference = form.get("reference") ? https.parse(form.get("reference")) : ""
      const saved = await db.updateOne({ owner, kind: "exam-session", id: session.id, revision: z.coerce.number().int().positive().parse(form.get("revision")) },
        { $set: { name: title.parse(form.get("name")), "data.date": date("date"), "data.opens": date("opens"), "data.closes": date("closes"), "data.notification": date("notification"), "data.status": title.parse(form.get("status")), "data.reference": reference }, $inc: { revision: 1 } })
      if (!saved.matchedCount) throw new Error("This session changed. Reload and try again.")
    } else if (operation === "checklist") {
      const subject = form.get("subject") ? (await requireReference("subject", id.parse(form.get("subject")))).id : ""
      const current = form.get("id") ? await requireReference("template", id.parse(form.get("id"))) : null
      if (current && !subject && current.data.phase21Default !== true) throw new Error("Choose the default checklist.")
      const activities = parseActivities(z.string().min(1).max(15000).parse(form.get("activities")), current?.data.activities as Activity[] | undefined)
      if (!activities.length) throw new Error("Add at least one activity.")
      if (current) {
        const result = await db.updateOne({ owner, kind: "template", id: current.id, revision: z.coerce.number().int().positive().parse(form.get("revision")) }, { $set: { "data.activities": activities }, $inc: { revision: 1 } })
        if (!result.matchedCount) throw new Error("This checklist changed. Reload and try again.")
      } else if (subject) {
        await db.create({ owner, kind: "template", id: newId(), key: "subject-" + subject, name: "Subject checklist", data: { subjects: [subject], activities } })
      } else throw new Error("Initialize the catalogue first.")
    } else throw new Error("Choose an available catalogue action.")
    revalidatePath("/admin")
    revalidatePath("/dashboard", "layout")
    return "Saved."
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return "A matching catalogue record already exists."
    if (error instanceof Error && !/Mongo|Cast|Zod/.test(error.name)) return error.message
    return "Check the entered values and try again."
  }
}

