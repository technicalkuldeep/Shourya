import { shiftDate } from "./rules"

export type ExamCode = "AFCAT" | "CDS"

export function examCode(name: string): ExamCode {
  return /^(cds|combined)/i.test(name) ? "CDS" : "AFCAT"
}

export function examAvailable(subject: string, exam: ExamCode, explicit?: boolean, legacy?: boolean) {
  return explicit ?? legacy ?? (exam === "AFCAT" || subject.toLowerCase() !== "reasoning")
}

export function estimate(value: unknown): number | null {
  if (value == null || value === "") return null
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN
  if (!Number.isFinite(number) || number < 0 || number > 120) throw new Error("Enter an expected question count between 0 and 120.")
  return number
}

export function overlapTopic(name: string) {
  if (/^tsd [12]$/i.test(name)) return "Time, Speed and Distance"
  if (/^area and perimeter [12]$/i.test(name)) return "Area and Perimeter"
  return undefined
}

export function allocationConflicts(chapters: { name?: string; expected: number | null; limit?: number | null }[]) {
  const groups = new Map<string, { sum: number; count: number; limit: number }>()
  for (const chapter of chapters) {
    const topic = overlapTopic(chapter.name ?? "")
    if (!topic) continue
    const group = groups.get(topic) ?? { sum: 0, count: 0, limit: Infinity }
    if (chapter.expected && chapter.expected > 0) {
      group.sum += chapter.expected
      group.count += 1
    }
    if (chapter.limit != null) group.limit = Math.min(group.limit, chapter.limit)
    groups.set(topic, group)
  }
  return [...groups].filter(([, group]) => group.sum > group.limit + 1e-9 || group.count > 1 && group.limit === Infinity).map(([topic]) => topic)
}

export function coverage(chapters: { name?: string; expected: number | null; percent: number; limit?: number | null }[], exam: ExamCode) {
  const configured = chapters.filter(row => row.expected !== null)
  const total = configured.reduce((sum, row) => sum + (row.expected ?? 0), 0)
  const complete = configured.reduce((sum, row) => sum + (row.percent === 100 ? row.expected ?? 0 : 0), 0)
  const conflicts = allocationConflicts(chapters)
  const valid = conflicts.length === 0 && (exam === "CDS" || total <= 100)
  const multiplier = exam === "AFCAT" ? 3 : 1
  return { total: total * multiplier, covered: valid ? complete * multiplier : null, configured: configured.length, unknown: chapters.length - configured.length, valid, conflicts }
}

export function targetStreak(rows: { day: string; done: number; total: number }[], today: string) {
  const successful = [...new Set(rows.filter(row => row.day <= today && row.total > 0 && row.done === row.total).map(row => row.day))].sort()
  let longest = 0
  let run = 0
  let previous = ""
  for (const day of successful) {
    run = previous === shiftDate(day, -1) ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }
  return { current: previous === today || previous === shiftDate(today, -1) ? run : 0, longest, successful: successful.length }
}


export function preparationFrom(requested?: string, accountStart?: string) {
  if (!requested) return accountStart
  return accountStart && accountStart > requested ? accountStart : requested
}
