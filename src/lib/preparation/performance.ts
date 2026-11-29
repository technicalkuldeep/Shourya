import { z } from "zod"
import { dateKey, id, shiftDate, type Activity } from "./rules"

export const testTypes = ["Full-length", "Subject", "Chapter"] as const
export const providers = ["Testbook", "Journey Extraordinary", "Other"] as const

const questions = z.coerce.number().int().min(0).max(100000)
const marks = z.coerce.number().finite().min(-100000).max(100000)
const requiredNumber = (value: unknown) => value === "" || value == null ? NaN : value
const label = z.string().trim().min(1).max(150)
const optionalNumber = (value: unknown) => value === "" || value == null ? undefined : value

export const mockResult = z.object({
  exam: id, variant: z.union([id, z.literal("")]), subject: z.union([id, z.literal("")]),
  chapters: z.array(id).max(12),
  type: z.enum(testTypes), provider: z.enum(providers), customProvider: z.string().trim().max(150),
  title: label, day: dateKey, attempted: z.preprocess(requiredNumber, questions),
  correct: z.preprocess(optionalNumber, questions.optional()),
  incorrect: z.preprocess(optionalNumber, questions.optional()),
  total: z.preprocess(optionalNumber, questions.optional()),
  obtained: z.preprocess(requiredNumber, marks), maximum: z.preprocess(requiredNumber, marks.refine(value => value > 0)),
  minutes: z.preprocess(optionalNumber, questions.max(1440).optional()),
  url: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(2048).refine(value => !new URL(value).username && !new URL(value).password)]),
  remarks: z.string().trim().max(2000),
  breakdown: z.array(z.object({ ref: id, obtained: marks, maximum: marks.positive() }).refine(row => row.obtained <= row.maximum)).max(30).optional(),
}).refine(row => row.correct === undefined || row.correct <= row.attempted, "Correct answers cannot exceed attempted questions.")
  .refine(row => (row.correct ?? 0) + (row.incorrect ?? 0) <= row.attempted, "Known answers cannot exceed attempted questions.")
  .refine(row => row.total === undefined || row.attempted <= row.total, "Attempted questions cannot exceed available questions.")
  .refine(row => row.obtained <= row.maximum, "Marks obtained cannot exceed maximum marks.")
  .refine(row => row.provider !== "Other" || !!row.customProvider, "Enter the provider name.")

export type MockResult = z.infer<typeof mockResult>
export const ratio = (value: number | null | undefined, total: number | null | undefined) => typeof value !== "number" || !total ? null : Math.round(value / total * 1000) / 10

export function weightedAccuracy(rows: Pick<MockResult, "correct" | "attempted">[]) {
  const known = rows.filter(row => typeof row.correct === "number" && row.attempted > 0)
  return ratio(known.reduce((sum, row) => sum + (row.correct ?? 0), 0), known.reduce((sum, row) => sum + row.attempted, 0))
}

export function activityBreakdown(chapters: { subject: string; activities: Activity[]; values: Record<string, number> }[]) {
  const totals = new Map<string, { key: string; name: string; done: number; total: number }>()
  for (const chapter of chapters) for (const item of chapter.activities) {
    if (!item.enabled) continue
    const row = totals.get(item.key) ?? { key: item.key, name: item.name, done: 0, total: 0 }
    row.total++
    const target = item.type === "percentage" ? 100 : item.type === "binary" ? 1 : item.target
    if (target > 0 && (chapter.values[item.key] ?? 0) >= target) row.done++
    totals.set(item.key, row)
  }
  return [...totals.values()]
}

export function calendarDays(month: string) {
  const start = month + "-01"
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()
  return Array.from({ length: last }, (_, index) => shiftDate(start, index))
}




