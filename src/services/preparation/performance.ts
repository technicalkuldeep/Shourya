import "server-only"
import { preparationStore, sharedOwner } from "./store"
import { targetWorkspace } from "./targets"
import { chapterApplies } from "./chapter-order"
import type { MockResult } from "@/lib/preparation/performance"

export async function performanceWorkspace() {
  const ws = await targetWorkspace()
  const mappings = await ws.db.find({ owner: sharedOwner, kind: "mapping" }).lean()
  const variants = ws.library.variants.filter(row => ws.exams.some(exam => row.data.exam === exam.id))
  const options = ws.exams.flatMap(exam => [undefined, ...variants.filter(row => row.data.exam === exam.id)].map(variant => {
    const allowed = (variant?.data.subjects ?? exam.data.subjects ?? []) as string[]
    return {
      exam: exam.id, variant: variant?.id ?? "",
      subjects: ws.library.subjects.filter(row => allowed.includes(row.id)).map(row => ({
        id: row.id, name: row.name, chapters: ws.library.chapters.filter(chapter => chapter.data.subject === row.id &&
          chapterApplies(chapter, row.name, exam, mappings, variant)).map(chapter => ({ id: chapter.id, name: chapter.name })),
      })),
    }
  }))
  return { ...ws, options, variants }
}

export async function mockRecords(owner: string, filter: { exam?: string; start?: string; end?: string } = {}) {
  const db = await preparationStore()
  const { exam, start, end } = filter
  const records = await db.find({ owner, kind: "mock", archived: false, ...(exam ? { "data.exam": exam } : {}),
    ...(start || end ? { day: { ...(start ? { $gte: start } : {}), ...(end ? { $lte: end } : {}) } } : {}) })
    .sort({ day: -1, createdAt: -1 }).limit(500).lean()
  return records.map(row => ({ id: row.id, revision: row.revision, ...(row.data as MockResult) }))
}
