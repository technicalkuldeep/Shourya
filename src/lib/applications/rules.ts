import { z } from "zod"

export const categories = ["Defence", "Government Job"] as const
export const statuses = ["Live", "Completed"] as const
export const examStatuses = ["Pending", "Admit Card Released", "Completed", "Not Appeared", "Cancelled or Postponed", "Not Applicable"] as const
export const outcomes = ["Awaiting Result", "Qualified", "Not Qualified", "Shortlisted for Next Stage", "Selected", "Not Selected", "Withdrawn", "Other"] as const
export const dateModes = ["To be announced", "Exact date", "Tentative month"] as const
export const applicationId = z.string().uuid()
const note = z.string().trim().max(3000).default("")
const label = z.string().trim().min(1).max(160)
const day = z.union([z.iso.date(), z.literal("")]).default("")
const month = z.union([z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), z.literal("")]).default("")
const url = (hosts?: string[]) => z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(2048).refine(value => {
  const parsed = new URL(value)
  return !parsed.username && !parsed.password && (!hosts || parsed.protocol === "https:" && hosts.includes(parsed.hostname))
})]).default("")
const number = z.preprocess(value => value == null || value === "" ? null : value, z.coerce.number().finite().min(-1e7).max(1e7).nullable())
const nonnegative = number.refine(value => value === null || value >= 0)
export const applicationInput = z.object({
  name: label, role: label, category: z.enum(categories),
  eligibility: note, eligibilityUrl: url(), syllabus: note, syllabusUrl: url(),
  dateMode: z.enum(dateModes).default("To be announced"), examDate: day, examMonth: month, ssbMonth: month,
  status: z.enum(statuses).default("Live"), applied: day, portal: url(),
  passwordManager: z.string().trim().max(160).default(""),
  fees: nonnegative.refine(value => value === null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-6),
  examStatus: z.enum(examStatuses).default("Pending"), attempted: nonnegative.refine(value => value === null || Number.isInteger(value)),
  actualDate: day, attemptNotes: note, score: number, maxScore: nonnegative.refine(value => value === null || value > 0),
  result: z.enum(outcomes).default("Awaiting Result"), outcomeNotes: note,
  documents: url(["drive.google.com", "docs.google.com"]), remarks: note,
}).refine(row => row.dateMode !== "Exact date" || Boolean(row.examDate), "Enter the exact exam date.")
  .refine(row => row.dateMode !== "Tentative month" || Boolean(row.examMonth), "Enter the tentative exam month.")
  .refine(row => row.score === null || row.maxScore === null || row.score <= row.maxScore, "The score cannot exceed maximum marks.")
  .transform(row => ({ ...row, examDate: row.dateMode === "Exact date" ? row.examDate : "", examMonth: row.dateMode === "Tentative month" ? row.examMonth : "", ssbMonth: row.category === "Defence" ? row.ssbMonth : "" }))
export const entryExamStatuses = ["Pending", "Completed", "Not Appeared", "Not Applicable"] as const
export const entryResults = ["Pending", "Qualified", "Not Qualified", "Shortlisted", "Selected", "Not Selected", "Other"] as const
export const applicationEntry = z.object({
  name: label, role: z.string().trim().max(160).default(""), category: z.enum(categories),
  eligibility: note, syllabus: note, applied: day, examDate: day, ssbMonth: month,
  status: z.enum(statuses).default("Live"), portal: url(),
  fees: nonnegative.refine(value => value === null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-6),
  examStatus: z.union([z.enum(entryExamStatuses), z.literal("")]).default("Pending"),
  totalMarks: nonnegative.optional(), marksAttempted: nonnegative.optional(), score: number.optional(),
  resultChoice: z.union([z.enum(entryResults), z.literal("")]).default(""),
  documents: url(["drive.google.com", "docs.google.com"]), resultText: z.string().trim().max(300).default(""),
})

export function applicationEntryPatch(entry: z.infer<typeof applicationEntry>, previous?: ApplicationFields) {
  const { examDate, examStatus, ssbMonth, resultText, resultChoice, totalMarks, marksAttempted, score, ...basic } = entry
  const change: Partial<ApplicationFields> = { ...basic }
  if (examStatus === "Completed") {
    if (totalMarks !== undefined) change.maxScore = totalMarks
    if (marksAttempted !== undefined) change.marksAttempted = marksAttempted
    if (score !== undefined) change.score = score
  }
  if (examDate || previous?.dateMode !== "Tentative month") {
    change.examDate = examDate
    change.dateMode = examDate ? "Exact date" : "To be announced"
  }
  if (examStatus) change.examStatus = examStatus
  if (entry.category === "Defence") change.ssbMonth = ssbMonth
  if (resultChoice) {
    change.result = resultChoice === "Pending" ? "Awaiting Result" : resultChoice === "Shortlisted" ? "Shortlisted for Next Stage" : resultChoice
    change.resultText = resultChoice === "Other" ? resultText : ""
  }
  return change
}
export type ApplicationFields = z.infer<typeof applicationInput> & { resultText?: string; marksAttempted?: number | null }
export function validApplicationMarks(entry: z.infer<typeof applicationEntry>, previous?: ApplicationFields) {
  if (entry.examStatus !== "Completed") return true
  const total = entry.totalMarks === undefined ? previous?.maxScore : entry.totalMarks
  const attempted = entry.marksAttempted === undefined ? previous?.marksAttempted : entry.marksAttempted
  const score = entry.score === undefined ? previous?.score : entry.score
  return total == null || (attempted == null || attempted <= total) && (score == null || score <= total)
}
export type ApplicationRow = ApplicationFields & { id: string; archived: boolean; revision: number; starred?: boolean }

export function csvCell(value: string | number | null) {
  let cell = String(value ?? "")
  if (/^\s*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(cell) && typeof value !== "number") cell = "'" + cell
  return '"' + cell.replaceAll('"', '""') + '"'
}

export function isUpcoming(row: Pick<ApplicationFields, "examDate" | "examMonth" | "dateMode" | "status" | "examStatus">, today: string) {
  return row.status === "Live" && (row.examStatus === "Pending" || row.examStatus === "Admit Card Released") &&
    (row.examDate ? row.examDate >= today : row.dateMode === "Tentative month" && !!row.examMonth && row.examMonth >= today.slice(0, 7))
}
