import "server-only"
import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { requireAdministrator } from "@/lib/auth/guards"
import { catalog, type CatalogKind } from "@/config/preparation"
import { fields } from "@/config/catalog-fields"
import { activity, dateKey, https, id, importRows, normalizeName, normalizeResource, notes, title, type Activity } from "@/lib/preparation/rules"
import { newId, preparationStore, requireReference, sharedOwner } from "./store"

export function parseActivities(input: string, previous: Activity[] = []) {
  const rows = input.split(/\r?\n/).filter(line => line.trim()).slice(0, 61)
  if (rows.length > 60) throw new Error("A template can contain up to 60 activities.")
  const names = new Set<string>()
  return rows.map(row => {
    const [name = "", type = "binary", weight = "1", target = "1", requirement = "required", description = ""] = row.split("|").map(value => value.trim())
    const key = normalizeName(name)
    if (names.has(key) || !["required", "optional"].includes(requirement)) throw new Error("Use unique activity names and a valid requirement.")
    names.add(key)
    return activity.parse({
      key: previous.find(item => normalizeName(item.name) === key && item.type === type && item.target === Number(target))?.key ?? randomUUID(),
      name, type, target: Number(target), weight: Number(weight), optional: requirement === "optional", enabled: true, description,
    })
  })
}

export async function saveCatalogRecord(kind: CatalogKind, form: FormData) {
  await requireAdministrator()
  const db = await preparationStore()
  await db.init()
  const existingId = form.get("id")
  const existing = existingId ? await db.findOne({ owner: sharedOwner, kind, id: id.parse(existingId) }).lean() : null
  if (existingId && !existing) throw new Error("Record unavailable.")
  if (form.get("intent") === "archive" || form.get("intent") === "restore") {
    if (!existing) throw new Error("Record unavailable.")
    await db.updateOne({ owner: sharedOwner, kind, id: existing.id }, { $set: { archived: form.get("intent") === "archive" }, $inc: { revision: 1 } })
    revalidatePath("/admin"); revalidatePath("/dashboard", "layout")
    return
  }

  const name = title.parse(form.get("name"))
  const data: Record<string, unknown> = { ...existing?.data, description: notes.parse(form.get("description") ?? "") }
  const refs = new Map<string, Awaited<ReturnType<typeof requireReference>>>()
  for (const field of fields[kind]) {
    const value = String(form.get(field.key) ?? "").trim()
    if (field.kind === "many" && field.ref) {
      const values = [...new Set(form.getAll(field.key).map(raw => id.parse(raw)))]
      if (values.length > 100) throw new Error("Select at most 100 records.")
      await Promise.all(values.map(async value => refs.set(value, await requireReference(field.ref!, value))))
      data[field.key] = values
      continue
    }
    if (!value) { if (field.required) throw new Error(field.label + " is required."); delete data[field.key]; continue }
    if (field.ref) {
      refs.set(field.key, await requireReference(field.ref, id.parse(value)))
      data[field.key] = value
    } else if (field.key === "activities") {
      data.activities = parseActivities(value, existing?.data.activities as Activity[] | undefined)
    } else if (field.kind === "date") data[field.key] = dateKey.parse(value)
    else if (field.key === "url") Object.assign(data, normalizeResource(value))
    else if (field.kind === "url") data[field.key] = https.parse(value)
    else if (field.kind === "number") data[field.key] = z.coerce.number().min(0).max(100000).parse(value)
    else if (field.options) {
      if (!field.options.includes(value)) throw new Error("Invalid selection.")
      data[field.key] = value
    } else data[field.key] = notes.parse(value)
  }
  if (kind === "chapter" && refs.has("category") && refs.get("category")?.data.subject !== data.subject) throw new Error("Choose a category in this subject.")
  if (kind === "mapping" && refs.has("variant") && refs.get("variant")?.data.exam !== data.exam) throw new Error("Choose a variant in this examination.")
  if (kind === "mapping" && (data.subtopics as string[]).some(value => refs.get(value)?.data.chapter !== data.chapter)) throw new Error("Choose subtopics from the mapped chapter.")
  if (kind === "shared" && refs.has("subtopic") && refs.get("subtopic")?.data.chapter !== data.chapter) throw new Error("Choose a subtopic in this chapter.")
  if (kind === "shared" && (data.resourceType === "YouTube video" && !data.video || data.resourceType === "YouTube playlist" && !data.list)) {
    throw new Error("Enter a matching YouTube video or playlist link.")
  }
  if (kind === "illustration" && !data.builtin && (!data.image || !data.attribution)) throw new Error("Choose built-in artwork or supply a licensed image and attribution.")
  if (kind === "template" && !data.activities) throw new Error("Add at least one preparation activity.")

  if (existing && kind === "category" && existing.data.subject !== data.subject && await db.exists({ owner: sharedOwner, kind: "chapter", "data.category": existing.id })) {
    throw new Error("Move the chapters to another category before changing this category’s subject.")
  }
  if (existing && kind === "variant" && existing.data.exam !== data.exam && await db.exists({ owner: sharedOwner, kind: "mapping", "data.variant": existing.id })) {
    throw new Error("This variant has chapter mappings. Create a new variant for the other examination.")
  }
  if (existing && kind === "subtopic" && existing.data.chapter !== data.chapter) {
    throw new Error("Create a new subtopic in the destination chapter to preserve existing links.")
  }

  const parent = String(data.subject ?? data.exam ?? data.chapter ?? "")
  const scope = kind === "mapping" ? String(data.exam) + ":" + String(data.variant ?? "") : parent
  const chapter = String(data.chapter ?? "")
  const key = kind === "mapping" ? chapter : normalizeName(name)
  const latestChapter = kind === "chapter" && !existing
    ? await db.findOne({ owner: sharedOwner, kind, scope }).sort({ order: -1 }).lean()
    : null
  const order = kind === "chapter" ? existing?.order ?? ((latestChapter?.order ?? -1) + 1)
    : z.coerce.number().int().min(0).max(1_000_000).parse(form.get("order") ?? 0)
  const updated = { name, key, scope, parent, chapter, order, data }
  if (existing) {
    const revision = z.coerce.number().int().positive().parse(form.get("revision"))
    const result = await db.updateOne({ id: existing.id, owner: sharedOwner, kind, revision }, { $set: updated, $inc: { revision: 1 } })
    if (!result.matchedCount) throw new Error("This record changed. Reload and try again.")
  } else {
    await db.create({ ...updated, owner: sharedOwner, id: newId(), kind })
  }
  revalidatePath("/admin")
  revalidatePath("/dashboard", "layout")
}

export async function importCatalogChapters(form: FormData) {
  await requireAdministrator()
  const subject = id.parse(form.get("subject"))
  await requireReference("subject", subject)
  const category = String(form.get("category") ?? "")
  const template = String(form.get("template") ?? "")
  const illustration = String(form.get("illustration") ?? "")
  if (category && (await requireReference("category", id.parse(category))).data.subject !== subject) throw new Error("Category belongs to another subject.")
  if (template) await requireReference("template", id.parse(template))
  if (illustration) await requireReference("illustration", id.parse(illustration))
  const exams = [...new Set(form.getAll("exam").map(value => id.parse(value)))]
  if (exams.length > 20) throw new Error("Select at most 20 examinations.")
  await Promise.all(exams.map(value => requireReference("exam", value)))
  const rows = importRows(z.string().max(20000).parse(form.get("rows")))
  const duplicateMode = z.enum(["skip", "map"]).parse(form.get("duplicates") ?? "skip")
  if (!rows.length || rows.length > 100 || rows.some(row => !row.valid)) throw new Error("Provide 1–100 valid chapter names.")
  const db = await preparationStore()
  await db.init()
  const owner = sharedOwner
  const last = await db.findOne({ owner, kind: "chapter", scope: subject }).sort({ order: -1 }).lean()
  let order = Math.min(999900, last?.order ?? 0)
  let created = 0
  let skipped = 0
  for (const row of rows) {
    if (row.duplicate) { skipped++; continue }
    const key = normalizeName(row.name)
    let chapter = await db.findOne({ owner, kind: "chapter", scope: subject, key }).lean()
    let inserted = false
    if (!chapter) {
      try {
        chapter = (await db.create({ owner, kind: "chapter", id: newId(), scope: subject, key, name: row.name, parent: subject, order: ++order, data: { subject, category, template, illustration } })).toObject()
        created++
        inserted = true
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error
        chapter = await db.findOne({ owner, kind: "chapter", scope: subject, key }).lean()
        skipped++
      }
    } else skipped++
    if (!chapter || chapter.archived || (!inserted && duplicateMode === "skip")) continue
    for (const exam of exams) {
      await db.updateOne({ owner, kind: "mapping", scope: exam + ":", key: chapter.id }, {
        $setOnInsert: { id: newId(), name: chapter.name, parent: exam, chapter: chapter.id, data: { exam, chapter: chapter.id, subtopics: [] } },
      }, { upsert: true })
    }
  }
  revalidatePath("/admin")
  revalidatePath("/dashboard", "layout")
  return `${created} chapters created. ${skipped} duplicates skipped.`
}

export function isCatalogKind(value: string): value is CatalogKind {
  return Object.hasOwn(catalog, value)
}


