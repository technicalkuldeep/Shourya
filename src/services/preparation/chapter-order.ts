import "server-only"
import { examAvailable, examCode, type ExamCode } from "@/lib/preparation/phase22"
import type { PreparationRecord } from "@/models/preparation"
import { preparationStore, sharedOwner } from "./store"

export async function orderedChapters(archived = false) {
  const db = await preparationStore()
  const [chapters, subjects] = await Promise.all([
    db.find({ owner: sharedOwner, kind: "chapter", ...(archived ? {} : { archived: false }) }).sort({ order: 1, id: 1 }).lean(),
    db.find({ owner: sharedOwner, kind: "subject", archived: false }).lean(),
  ])
  return applyChapterOrder(chapters, subjects)
}

export function applyChapterOrder(chapters: PreparationRecord[], subjects: PreparationRecord[]) {
  const ranks = new Map(subjects.map(subject => [subject.id, new Map(((subject.data.chapterOrder ?? []) as string[]).map((id, index) => [id, index]))]))
  return chapters.sort((a, b) => {
    if (a.data.subject !== b.data.subject) return String(a.data.subject).localeCompare(String(b.data.subject))
    const rank = ranks.get(String(a.data.subject))
    return (rank?.get(a.id) ?? Infinity) - (rank?.get(b.id) ?? Infinity) || a.order - b.order || a.id.localeCompare(b.id)
  })
}

export function chapterApplies(chapter: PreparationRecord, subject: string, exam: PreparationRecord, mappings: PreparationRecord[], variant?: PreparationRecord) {
  const code = examCode(exam.name)
  const subjects = (variant?.data.subjects ?? exam.data.subjects ?? []) as string[]
  if (subjects.length && !subjects.includes(String(chapter.data.subject))) return false
  if (code === "CDS" && subject.toLowerCase() === "reasoning") return false
  const explicit = (chapter.data.examAvailability as Partial<Record<ExamCode, boolean>> | undefined)?.[code]
  const legacy = mappings.find(row => row.data.exam === exam.id && row.chapter === chapter.id && row.data.variant === variant?.id)
    ?? mappings.find(row => row.data.exam === exam.id && row.chapter === chapter.id && !row.data.variant)
  return examAvailable(subject, code, explicit, legacy ? !legacy.archived : undefined)
}
