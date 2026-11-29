import "server-only"
import { randomUUID } from "node:crypto"
import { z } from "zod"
import { activity, dateKey, groupDate, id, normalizeResource, notes, practiceInput, progress, title, type Activity } from "@/lib/preparation/rules"
import { resourceTypes } from "@/config/preparation"
import { User } from "@/models/user"
import { newId, preparationStore, requireReference, sharedOwner } from "./store"

const minutes = z.coerce.number().int().min(0).max(1440)
const quantity = z.coerce.number().min(0).max(100000)
const personalKinds = ["objective", "resource", "practice", "session"] as const
const opt = (form: FormData, key: string) => String(form.get(key) ?? "").trim()

async function appendEvent(owner: string, record: { id: string; name: string; chapter: string }, type: string, day: string, revision: number) {
  const db = await preparationStore()
  await db.updateOne({ owner, kind: "event", scope: record.id, key: type + ":" + revision }, {
    $setOnInsert: { id: newId(), name: record.name, chapter: record.chapter, day, data: { type }, order: -Date.now() },
  }, { upsert: true })
}

export async function templateFor(chapter: { data: Record<string, unknown> }) {
  const db = await preparationStore()
  const configured = chapter.data.template
  const override = typeof configured === "string" && configured
    ? await db.findOne({ owner: sharedOwner, kind: "template", id: configured, archived: false }).lean()
    : null
  const template = override ?? await db.findOne({ owner: sharedOwner, kind: "template", archived: false, "data.subjects": chapter.data.subject }).sort({ order: 1, id: 1 }).lean()
  const fallback = template ?? await db.findOne({ owner: sharedOwner, kind: "template", archived: false, "data.phase21Default": true }).lean()
  return { activities: (fallback?.data.activities ?? []) as Activity[], template: fallback?.id, version: fallback?.revision }
}

export async function saveStudent(owner: string, timezone: string, form: FormData) {
  const db = await preparationStore()
  const operation = opt(form, "operation")
  await db.init()
  const today = groupDate(new Date(), timezone)
  if (operation === "profile") {
    const selections = [...new Set(form.getAll("selection").map(value => id.parse(value)))]
    const priorities = [...new Set(form.getAll("priority").map(value => id.parse(value)))]
    if (selections.length > 40 || priorities.length > 40) throw new Error("Choose fewer records.")
    const profileTimezone = z.string().max(80).parse(form.get("timezone"))
    try { new Intl.DateTimeFormat("en", { timeZone: profileTimezone }) } catch { throw new Error("Choose a valid timezone.") }
    for (const selection of selections) {
      const target = await db.findOne({ owner: sharedOwner, id: selection, kind: { $in: ["exam", "variant"] }, archived: false }).lean()
      if (!target) throw new Error("Examination selection unavailable.")
      if (target.kind === "variant") await requireReference("exam", id.parse(target.data.exam))
    }
    await Promise.all(priorities.map(value => requireReference("subject", value)))
    const data = { selections, priorities, target: minutes.parse(form.get("target")) }
    await db.updateOne({ owner, kind: "profile", key: "profile", scope: "" }, { $set: { "data.selections": data.selections, "data.priorities": data.priorities, "data.target": data.target }, $setOnInsert: { id: newId(), name: "Study preferences" } }, { upsert: true })
    if (profileTimezone !== timezone) await User.updateOne({ _id: owner }, { $set: { "preferences.timezone": profileTimezone } })
    return
  }

  if (["pause", "resume", "finish", "cancel"].includes(operation)) {
    const current = await db.findOne({ owner, kind: "session", slot: "timer", id: id.parse(form.get("id")) }).lean()
    if (!current) throw new Error("This timer is no longer active.")
    const state = current.data.state
    if (operation === "pause" && state !== "active" || operation === "resume" && state !== "paused") throw new Error("This timer changed in another tab.")
    const now = Date.now()
    const activeStart = Number(current.data.runningSince ?? 0)
    const accumulated = Number(current.data.elapsedMs ?? 0) + (state === "active" ? Math.max(0, now - activeStart) : 0)
    const elapsedMs = Math.min(accumulated, 86400000)
    const data = { ...current.data, state: operation === "pause" ? "paused" : operation === "resume" ? "active" : operation === "finish" ? "finished" : "cancelled",
      runningSince: operation === "resume" ? now : null, elapsedMs, ...(operation === "finish" ? { minutes: Math.round(elapsedMs / 60000), end: now, pausedMs: Math.max(0, now - Number(current.data.start) - accumulated) } : {}) }
    const ends = operation === "finish" || operation === "cancel"
    const changed = await db.updateOne({ owner, id: current.id, kind: "session", revision: current.revision, slot: "timer" }, {
      $set: { data, ...(ends ? { day: today, archived: operation === "cancel" } : {}) },
      $inc: { revision: 1 }, ...(ends ? { $unset: { slot: 1 } } : {}),
    })
    if (!changed.matchedCount) throw new Error("This timer changed in another tab.")
    if (operation === "finish") await appendEvent(owner, current, "Study session finished", today, current.revision + 1)
    return
  }

  if (operation === "archive") {
    const kind = z.enum(personalKinds).parse(form.get("kind"))
    const result = await db.updateOne({ owner, kind, id: id.parse(form.get("id")), archived: false, slot: { $exists: false } }, { $set: { archived: true }, $inc: { revision: 1 } })
    if (!result.matchedCount) throw new Error("Record unavailable.")
    return
  }

  const chapter = opt(form, "chapter")
  const subject = opt(form, "subject")
  const chapterRecord = chapter ? await requireReference("chapter", id.parse(chapter)) : null
  if (subject) await requireReference("subject", id.parse(subject))
  if (chapterRecord && subject && chapterRecord.data.subject !== subject) throw new Error("Choose the chapter’s subject.")
  const primarySubject = chapterRecord ? String(chapterRecord.data.subject) : subject

  if (operation === "note" || operation === "journal") {
    const day = operation === "journal" ? dateKey.parse(form.get("day")) : ""
    if (operation === "note" && !chapterRecord) throw new Error("Choose a chapter.")
    const text = notes.parse(form.get("notes"))
    const key = chapter || day
    await db.updateOne({ owner, kind: operation, scope: "", key }, { $set: { data: { text } }, $setOnInsert: { id: newId(), chapter, day, name: operation === "note" ? "Chapter notes" : "Journal entry" } }, { upsert: true })
    return
  }

  if (operation === "complete-resource") {
    const target = id.parse(form.get("resource"))
    const resource = await db.findOne({ owner: { $in: [owner, sharedOwner] }, kind: { $in: ["resource", "shared"] }, id: target, archived: false }).lean()
    if (!resource) throw new Error("Resource unavailable.")
    const done = form.get("done") === "yes"
    const completion = { owner, kind: "completion", scope: "", key: target }
    const result = await db.findOneAndUpdate({ ...completion, "data.done": { $ne: done } }, {
      $set: { data: { done, completedAt: done ? new Date() : null }, day: today },
      $inc: { revision: 1 }, $setOnInsert: { id: newId(), chapter: resource.chapter, name: resource.name },
    }, { upsert: true, returnDocument: "after" }).lean().catch(async error => {
      if ((error as { code?: number }).code === 11000 && await db.exists({ ...completion, "data.done": done })) return null
      throw error
    })
    if (done && result) await appendEvent(owner, result, "Resource completed", today, result.revision)
    return
  }

  if (operation === "progress" || operation === "custom" || operation === "configure-activity") {
    if (!chapterRecord) throw new Error("Choose a chapter.")
    const saved = await db.findOne({ owner, kind: "progress", scope: "", key: chapter }).lean()
    const base: Record<string, unknown> = saved ? saved.data : await templateFor(chapterRecord)
    const activities = (base.activities ?? []) as Activity[]
    const values = (base.values ?? {}) as Record<string, number>
    if (operation === "custom") {
      if (activities.length >= 100) throw new Error("This checklist is full.")
      activities.push(activity.parse({
        key: randomUUID(), name: title.parse(form.get("name")), description: "", type: "target",
        weight: z.coerce.number().positive().max(1000).parse(form.get("weight")), target: z.coerce.number().positive().max(100000).parse(form.get("target")),
        optional: form.get("optional") === "yes", enabled: true,
      }))
    } else if (operation === "configure-activity") {
      const item = activities.find(activity => activity.key === form.get("activity"))
      if (!item) throw new Error("Activity unavailable.")
      item.weight = z.coerce.number().positive().max(1000).parse(form.get("weight"))
      item.enabled = form.get("enabled") === "yes"
    } else {
      for (const item of activities) {
        if (!item.enabled || !form.has(item.key)) continue
        const value = String(form.getAll(item.key).at(-1) ?? "").trim()
        if (value === "") delete values[item.key]
        else if (item.type === "binary") values[item.key] = z.union([z.literal(0), z.literal(1)]).parse(Number(value))
        else if (item.type === "percentage") values[item.key] = z.coerce.number().min(0).max(100).parse(value)
        else if (item.type === "target") values[item.key] = quantity.parse(value)
        else values[item.key] = z.coerce.number().int().min(0).max(100000).parse(value)
      }
    }
    const percent = progress(activities, values)
    const previous = Number(saved?.data.percent ?? 0)
    const data = { ...base, activities, values, percent, completedAt: percent === 100 ? base.completedAt ?? new Date() : null }
    const result = await db.findOneAndUpdate({ owner, kind: "progress", scope: "", key: chapter, revision: saved?.revision ?? { $exists: false } }, {
      $set: { data, day: today }, $inc: { revision: 1 },
      $setOnInsert: { id: newId(), chapter, name: chapterRecord.name },
    }, { upsert: !saved, returnDocument: "after" }).lean()
    if (!result) throw new Error("Your progress changed. Reload and try again.")
    if (percent !== previous) await appendEvent(owner, result, operation !== "progress" ? "Preparation progress corrected" : percent === 100 ? "Chapter checklist completed" : previous === 0 ? "Chapter preparation started" : "Preparation progress updated", today, result.revision)
    return
  }

  const kind = operation === "start" ? "session" : z.enum(personalKinds).parse(operation)
  const recordId = opt(form, "id")
  const existing = recordId ? await db.findOne({ owner, kind, id: id.parse(recordId), archived: false }).lean() : null
  if (recordId && !existing) throw new Error("Record unavailable.")
  if (existing?.slot) throw new Error(kind === "objective" ? "Edit this target in the Daily Planner." : "Finish your active timer first.")
  const name = title.parse(form.get("name"))
  const data: Record<string, unknown> = { notes: notes.parse(form.get("notes") ?? ""), subject: primarySubject }
  const day = operation === "start" || kind === "resource" ? existing?.day ?? today : dateKey.parse(form.get("day"))
  const order = kind === "objective" || kind === "resource" ? z.coerce.number().int().min(0).max(1000000).parse(form.get("order") ?? 0) : existing?.order ?? -Date.now()
  if (kind === "resource" || kind === "practice") {
    const provider = opt(form, "provider")
    if (provider) await requireReference("provider", id.parse(provider))
    data.provider = provider
    const url = opt(form, "url")
    if (url) Object.assign(data, normalizeResource(url))
  }
  if (kind === "resource") {
    data.resourceType = z.enum(resourceTypes).parse(form.get("resourceType"))
    if (data.resourceType === "YouTube video" && !data.video || data.resourceType === "YouTube playlist" && !data.list) {
      throw new Error("Enter a matching YouTube video or playlist link.")
    }
    data.timestamp = quantity.parse(form.get("timestamp") ?? 0)
    const subtopic = opt(form, "subtopic")
    if (subtopic && (await requireReference("subtopic", id.parse(subtopic))).chapter !== chapter) throw new Error("Choose a subtopic in this chapter.")
    data.subtopic = subtopic
  }
  if (kind === "practice") {
    Object.assign(data, practiceInput.parse(Object.fromEntries(["attempted", "correct", "incorrect", "unattempted"].map(key => [key, Number(form.get(key))]))))
    if (opt(form, "score")) data.score = z.coerce.number().min(-100000).max(100000).parse(form.get("score"))
  }
  if (kind === "objective") {
    data.priority = z.enum(["Normal", "High", "Low"]).parse(form.get("priority"))
    data.percent = z.coerce.number().min(0).max(100).parse(form.get("percent"))
    data.target = quantity.parse(form.get("target") ?? 0)
    const resource = opt(form, "resource")
    if (resource && !await db.exists({ owner: { $in: [owner, sharedOwner] }, id: id.parse(resource), kind: { $in: ["resource", "shared"] }, archived: false, ...(chapter ? { chapter } : {}) })) throw new Error("Resource unavailable.")
    data.resource = resource
    const item = opt(form, "activity")
    if (item) {
      if (!chapterRecord) throw new Error("Choose a chapter first.")
      const snapshot = await db.findOne({ owner, kind: "progress", scope: "", key: chapter }).lean()
      const activities = snapshot ? snapshot.data.activities as Activity[] : (await templateFor(chapterRecord)).activities
      if (!activities.some(activity => activity.key === item)) throw new Error("Choose an activity in this chapter.")
    }
    data.activity = item
  }
  data.minutes = minutes.parse(form.get("minutes") ?? 0)
  if (kind === "session") {
    data.activity = opt(form, "activity").slice(0, 150)
    const now = Date.now()
    Object.assign(data, operation === "start"
      ? { state: "active", start: now, runningSince: now, elapsedMs: 0, focusMinutes: minutes.parse(form.get("focusMinutes") ?? 0) }
      : { ...existing?.data, ...data, state: "finished", elapsedMs: Number(data.minutes) * 60000 })
  }
  const fields = { name, chapter, day, data, order }
  const stable = existing?.id ?? id.parse(form.get("requestId"))
  if (existing) {
    const revision = z.coerce.number().int().positive().parse(form.get("revision"))
    const result = await db.updateOne({ owner, kind, id: stable, revision, archived: false, slot: { $exists: false } }, { $set: fields, $inc: { revision: 1 } })
    if (!result.matchedCount) throw new Error("This record changed. Reload and try again.")
  } else {
    try {
      await db.create({ ...fields, owner, kind, key: stable, id: stable, ...(operation === "start" ? { slot: "timer" } : {}) })
    } catch (error) {
      if ((error as { code?: number }).code === 11000 && await db.exists({ owner, kind, id: stable })) return
      throw error
    }
  }
  const type = kind === "practice" ? existing ? "Practice result corrected" : "Practice result recorded"
    : kind === "objective" && data.percent === 100 && existing?.data.percent !== 100 ? "Objective completed"
    : operation === "session" ? existing ? "Study session corrected" : "Study session recorded" : ""
  if (type) await appendEvent(owner, { id: stable, name, chapter }, type, today, (existing?.revision ?? 0) + 1)
}



