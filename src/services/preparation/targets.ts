import "server-only"
import { chapterApplies } from "./chapter-order"
import { examCode, type ExamCode } from "@/lib/preparation/phase22"
import { z } from "zod"
import { dateKey, groupDate, id, type Activity } from "@/lib/preparation/rules"
import { effectiveProgress } from "@/lib/preparation/phase21"
import { catalogue, workspace } from "./read"
import { preparationStore, requireReference, sharedOwner, newId } from "./store"
import { templateFor } from "./student"

export function learnerExams(library: Awaited<ReturnType<typeof catalogue>>) {
  return library.exams.filter(exam => ["AFCAT", "AIRFORCECOMMONADMISSIONTEST", "CDS", "CDSE", "COMBINEDDEFENCESERVICESEXAMINATION", "COMBINEDDEFENCESERVICES"].includes(exam.name.toUpperCase().replace(/[^A-Z]/g, "")))
}

export async function targetWorkspace() {
  const [context, library] = await Promise.all([workspace(), catalogue()])
  const { db, owner, profile } = context
  const [sessions, savedResources, snapshots, completed, templates, mappings] = await Promise.all([
    db.find({ owner: sharedOwner, kind: "exam-session", archived: false }).sort({ order: 1 }).lean(),
    db.find({ owner: { $in: [owner, sharedOwner] }, kind: { $in: ["shared", "resource"] }, archived: false }).sort({ order: 1 }).lean(),
    db.find({ owner, kind: "progress" }).lean(),
    db.find({ owner, kind: "objective", archived: false, "data.targetActivity": true, "data.percent": 100, "data.state": { $ne: "cancelled" } }).select({ chapter: 1, "data.activity": 1 }).lean(),
    db.find({ owner: sharedOwner, kind: "template", archived: false }).sort({ order: 1, id: 1 }).lean(),
    db.find({ owner: sharedOwner, kind: "mapping" }).lean(),
  ])
  const quickResources = library.chapters.flatMap(row => Object.entries((row.data.quickLinks ?? {}) as Record<string, string>).flatMap(([type, url]) => {
    const resourceType = type === "Additional lecture" ? "YouTube video" : type
    if (!url || savedResources.some(link => link.chapter === row.id && link.data.url === url && link.data.resourceType === resourceType)) return []
    return [{ ...row, id: row.id + ":" + type, chapter: row.id, name: type, data: { url, resourceType, subject: row.data.subject } }]
  }))
  const resources = [...quickResources, ...savedResources]
  const checklist = new Map(snapshots.map(row => [row.chapter, row]))
  const finished = new Map<string, Set<string>>()
  for (const target of completed) {
    const keys = finished.get(target.chapter) ?? new Set<string>()
    keys.add(String(target.data.activity))
    finished.set(target.chapter, keys)
  }
  const chapters = library.chapters.map(row => {
    const snapshot = checklist.get(row.id)
    const template = templates.find(template => template.id === row.data.template)
      ?? templates.find(template => Array.isArray(template.data.subjects) && template.data.subjects.includes(row.data.subject))
      ?? templates.find(template => template.data.phase21Default === true)
    const activities = (snapshot?.data.activities ?? template?.data.activities ?? []) as Activity[]
    const manual = (snapshot?.data.values ?? {}) as Record<string, number>
    const { values, percent } = effectiveProgress(activities, manual, finished.get(row.id) ?? new Set())
    return { id: row.id, name: row.name, aliases: String(row.data.aliases ?? ""), subject: String(row.data.subject), activities, manual, values, percent, limits: (row.data.estimateLimits ?? {}) as Partial<Record<ExamCode, number | null>>, expected: (row.data.expected ?? {}) as Partial<Record<ExamCode, number | null>>, hasResources: resources.some(link => link.chapter === row.id || !link.chapter && link.data.subject === row.data.subject) }
  })
  const exams = learnerExams(library)
  const picks = (profile?.data.selections ?? []) as string[]
  const active = exams.find(row => row.id === profile?.data.activeExam)
    ?? exams.find(row => examCode(row.name) === "AFCAT") ?? exams[0]
  const options = (profile?.data.variants ?? {}) as Record<string, string>
  const variantFor = (examId: string) => {
    const selectedId = options[examId] ?? (examId === active?.id ? profile?.data.activeVariant : undefined)
    return library.variants.find(row => row.data.exam === examId && (selectedId === undefined ? picks.includes(row.id) : selectedId === row.id))
  }
  const variant = active && variantFor(active.id)
  const selected = active ? [{ exam: active, variant }] : []
  const forExam = (exam: typeof active, option?: typeof variant) => {
    if (!exam) return chapters
    const eligible = new Set(library.chapters.filter(row => chapterApplies(row, library.subjects.find(s => s.id === row.data.subject)?.name ?? "", exam, mappings, option)).map(row => row.id))
    return chapters.filter(row => eligible.has(row.id))
  }
  const activeChapters = forExam(active, variant)
  const allowed = (variant?.data.subjects ?? active?.data.subjects ?? []) as string[]
  const subjects = library.subjects.filter(subject => !active || allowed.includes(subject.id) || !allowed.length && activeChapters.some(row => row.subject === subject.id))
  return { ...context, library, exams, selected, sessions, chapters, resources, subjects, active, variant, activeChapters, forExam, variantFor }
}

export async function changeTarget(owner: string, timezone: string, form: FormData) {
  const db = await preparationStore()
  await db.init()
  const today = groupDate(new Date(), timezone)
  const operation = form.get("operation")
  if (operation === "active-exam") {
    const library = await catalogue()
    const exam = learnerExams(library).find(row => row.id === form.get("exam"))
    if (!exam) throw new Error("Choose an available examination.")
    const variant = form.get("variant") ? id.parse(form.get("variant")) : ""
    const session = form.get("session") ? id.parse(form.get("session")) : ""
    if (variant && !library.variants.some(row => row.id === variant && row.data.exam === exam.id)) throw new Error("Choose an available exam option.")
    if (session && !await db.exists({ owner: sharedOwner, kind: "exam-session", id: session, archived: false, "data.exam": exam.id })) throw new Error("Choose an available exam session.")
    await db.updateOne({ owner, kind: "profile", scope: "", key: "profile" },
      { $set: { "data.activeExam": exam.id, "data.activeVariant": variant, ["data.variants." + exam.id]: variant, ...(session ? { ["data.sessions." + exam.id]: session } : {}) }, $setOnInsert: { id: newId(), name: "Study preferences" } }, { upsert: true })
    return
  }
  if (operation === "exams") {
    const library = await catalogue()
    const exams = learnerExams(library)
    const sessions = await db.find({ owner: sharedOwner, kind: "exam-session", archived: false }).lean()
    const selections: string[] = []
    const selectedSessions: Record<string, string> = {}
    for (const exam of exams) {
      if (!form.has("exam-" + exam.id)) continue
      const variant = form.get("variant-" + exam.id)
      if (variant && !library.variants.some(row => row.id === variant && row.data.exam === exam.id)) throw new Error("Choose an available exam option.")
      const session = form.get("session-" + exam.id)
      if (session && !sessions.some(row => row.id === session && row.data.exam === exam.id)) throw new Error("Choose an available exam session.")
      selections.push(String(variant || exam.id))
      if (session) selectedSessions[exam.id] = String(session)
    }
    const query = { owner, kind: "profile", scope: "", key: "profile" }
    await db.updateOne(query, { $set: { "data.selections": selections, "data.sessions": selectedSessions }, $setOnInsert: { id: newId(), name: "Study preferences" } }, { upsert: true })
    return
  }
  if (operation === "add") {
    const chapter = await requireReference("chapter", id.parse(form.get("chapter")))
    const day = dateKey.parse(form.get("day") || today)
    const keys = [...new Set(z.array(z.string().min(1).max(100)).min(1).max(60).parse(form.getAll("activity")))]
    const progressFilter = { owner, kind: "progress", key: chapter.id, scope: "" }
    const snapshot = await db.findOne(progressFilter).lean()
    const template = snapshot?.data ?? await templateFor(chapter)
    const selectedActivities = (current: Record<string, unknown>) => {
      const actions = (current.activities as Activity[]).filter(item => item.enabled && keys.includes(item.key))
      if (actions.length !== keys.length) throw new Error("Choose activities available in this chapter.")
      return actions
    }
    let actions = selectedActivities(template)
    const request = form.get("repeat") === "yes" ? id.parse(form.get("requestId")) : ""
    if (!snapshot) {
      const saved = await db.findOneAndUpdate(progressFilter, {
        $setOnInsert: { id: newId(), chapter: chapter.id, name: chapter.name, data: { ...template, values: {}, percent: 0 } },
      }, { upsert: true, returnDocument: "after" }).lean().catch(async error => {
        if (error.code !== 11000) throw error
        return db.findOne(progressFilter).lean()
      })
      if (!saved) throw new Error("The checklist could not be saved.")
      actions = selectedActivities(saved.data)
    }
    await Promise.all(actions.map(async item => {
      const slot = ["target", chapter.id, item.key, day, request].join(":")
      const filter = { owner, kind: "objective", slot }
      const targetId = newId()
      await db.updateOne(filter, {
        $setOnInsert: { id: targetId, key: targetId, scope: "", day, chapter: chapter.id, name: item.name, data: { targetActivity: true, activity: item.key, percent: 0, subject: chapter.data.subject, repeat: request } },
      }, { upsert: true }).catch(async error => {
        if (error.code !== 11000 || !await db.exists(filter)) throw error
      })
    }))
    return
  }
  const recordId = id.parse(form.get("id"))
  const filter = { owner, kind: "objective", id: recordId, archived: false }
  const row = await db.findOne(filter).lean()
  if (!row) throw new Error("This target is unavailable.")
  const updateFilter = { ...filter, revision: row.revision }
  if (operation === "done" || operation === "undo") {
    const saved = await db.updateOne(updateFilter, { $set: { "data.percent": operation === "done" ? 100 : 0, "data.completedAt": operation === "done" ? new Date() : null, "data.completedDay": operation === "done" ? today : null }, $inc: { revision: 1 } })
    if (!saved.matchedCount) throw new Error("This target changed. Reload and try again.")
  } else if (operation === "remove") {
    const saved = await db.updateOne(updateFilter, { $set: { archived: true, "data.removedDay": today }, $unset: { slot: 1 }, $inc: { revision: 1 } })
    if (!saved.matchedCount) throw new Error("This target changed. Reload and try again.")
  } else if (operation === "edit" || operation === "reschedule") {
    if (row.data.percent === 100) throw new Error("Undo completion before editing.")
    const day = dateKey.parse(form.get("day"))
    const activityKey = form.get("activity")
    const changes: Record<string, unknown> = { day }
    if (row.data.targetActivity === true && activityKey && activityKey !== row.data.activity) {
      const snapshot = await db.findOne({ owner, kind: "progress", chapter: row.chapter, scope: "", key: row.chapter }).lean()
      const activities = (snapshot?.data.activities ?? []) as Activity[]
      const item = activities.find(item => item.enabled && item.key === activityKey)
      if (!item) throw new Error("Choose an activity in this chapter.")
      changes.name = item.name
      changes["data.activity"] = item.key
    }
    if (row.slot) changes.slot = ["target", row.chapter, changes["data.activity"] ?? row.data.activity, day, row.data.repeat ?? ""].join(":")
    const saved = await db.updateOne(updateFilter, { $set: changes, ...(row.day < today && row.day !== day ? { $addToSet: { "data.missedDays": row.day } } : {}), $inc: { revision: 1 } })
    if (!saved.matchedCount) throw new Error("This target changed. Reload and try again.")
  } else throw new Error("Choose a target action.")
}










