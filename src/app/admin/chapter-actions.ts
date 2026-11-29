"use server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { requireAdministrator } from "@/lib/auth/guards"
import { estimate } from "@/lib/preparation/phase22"
import { https, id, normalizeName, title } from "@/lib/preparation/rules"
import { orderedChapters } from "@/services/preparation/chapter-order"
import { newId, preparationStore, requireReference, sharedOwner } from "@/services/preparation/store"

const refresh = () => {
  revalidatePath("/admin")
  revalidatePath("/dashboard", "layout")
}

export async function reorderChapters(subjectId: string, revision: number, ids: string[]) {
  await requireAdministrator()
  try {
    const subject = await requireReference("subject", id.parse(subjectId))
    const current = (await orderedChapters()).filter(row => row.data.subject === subject.id)
    const valid = new Set(current.map(row => row.id))
    if (ids.length !== valid.size || new Set(ids).size !== valid.size || ids.some(key => !valid.has(key))) return "The chapter list changed. Reload to reorder it."
    const db = await preparationStore()
    const result = await db.updateOne({ owner: sharedOwner, kind: "subject", id: subject.id, revision, archived: false },
      { $set: { "data.chapterOrder": ids }, $inc: { revision: 1 } })
    if (!result.matchedCount) return "The order changed in another window. Reload to reorder it."
    refresh()
    return ""
  } catch {
    return "Could not save the chapter order. Try again."
  }
}

export async function editChapter(_: string, form: FormData) {
  await requireAdministrator()
  try {
    const db = await preparationStore()
    const subject = await requireReference("subject", id.parse(form.get("subject")))
    const chapter = form.get("id")
    const revision = z.coerce.number().int().positive()
    const filter = chapter ? { owner: sharedOwner, kind: "chapter", id: id.parse(chapter), "data.subject": subject.id, revision: revision.parse(form.get("revision")) } : null
    const operation = form.get("operation")
    if (filter && operation === "archive") {
      const saved = await db.updateOne(filter, { $set: { archived: form.has("archive") }, $inc: { revision: 1 } })
      if (!saved.matchedCount) return "The chapter changed. Reload and try again."
    } else {
      const afcat = form.has("afcat") ? estimate(form.get("afcat")) : undefined
      const cds = form.has("cds") ? estimate(form.get("cds")) : undefined
      if (afcat != null && afcat > 100) return "AFCAT has 100 questions. Enter an allocation of 100 or less."
      const changes: Record<string, unknown> = {}
      if (afcat !== undefined) changes["data.expected.AFCAT"] = afcat
      if (cds !== undefined) changes["data.expected.CDS"] = cds
      if (operation !== "estimate") {
        const name = title.parse(form.get("name"))
        const examAvailability = { AFCAT: form.has("availableAFCAT"), CDS: subject.name.toLowerCase() !== "reasoning" && form.has("availableCDS") }
        const links = Object.fromEntries(["YouTube video", "Notes", "Practice sheet", "Testbook", "Journey Extraordinary", "Additional lecture"].map(type => {
          const raw = form.get(type)
          const url = raw ? https.parse(raw) : ""
          if (url && (new URL(url).username || new URL(url).password)) throw new Error("Use a public HTTPS link.")
          return [type, url]
        }))
        const source = form.get("source") ? https.parse(form.get("source")) : ""
        const notes = z.string().max(1500).parse(form.get("notes") ?? "")
        const estimateLimits = { AFCAT: estimate(form.get("limitAFCAT")), CDS: estimate(form.get("limitCDS")) }
        if (filter) Object.assign(changes, { name, key: normalizeName(name), "data.examAvailability": examAvailability, "data.quickLinks": links, "data.estimateSource": source, "data.estimateNotes": notes, "data.estimateLimits": estimateLimits })
        else {
          const latest = await db.findOne({ owner: sharedOwner, kind: "chapter", "data.subject": subject.id }).sort({ order: -1 }).lean()
          await db.create({ owner: sharedOwner, kind: "chapter", id: newId(), parent: subject.id, scope: subject.id, key: normalizeName(name), name, order: (latest?.order ?? -1) + 1,
            data: { subject: subject.id, examAvailability, quickLinks: links, estimateSource: source, estimateNotes: notes, estimateLimits, expected: { AFCAT: afcat ?? null, CDS: cds ?? null } } })
        }
      }
      if (filter) {
        const saved = await db.updateOne(filter, { $set: changes, $inc: { revision: 1 } })
        if (!saved.matchedCount) return "The chapter changed. Reload and try again."
      }
    }
    refresh()
    return "Saved."
  } catch {
    return "Check the chapter name, estimates and HTTPS links. Chapter names must be unique within a subject."
  }
}

