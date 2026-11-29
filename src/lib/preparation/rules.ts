import { z } from "zod"

export const id = z.string().regex(/^[a-f0-9]{24}$/)
export const title = z.string().trim().min(1).max(150)
export const notes = z.string().trim().max(12000)
export const https = z.url().refine(value => {
  const url = new URL(value)
  return url.protocol === "https:" && !url.username && !url.password
})
export const dateKey = z.iso.date()
export const activity = z.object({
  key: z.union([z.uuid(), z.enum(["lecture", "notes", "notes-practice", "sheet", "testbook", "journey", "reattempt", "pyq"])]), name: title, description: notes, weight: z.number().positive().max(1000),
  type: z.enum(["binary", "lectures", "questions", "pages", "percentage", "target"]),
  target: z.number().positive().max(100000), optional: z.boolean(), enabled: z.boolean(),
})
export type Activity = z.infer<typeof activity>

export function progress(activities: Activity[], values: Record<string, number>) {
  let weighted = 0
  let weight = 0
  for (const item of activities) {
    if (!item.enabled || item.optional && !(item.key in values)) continue
    const target = item.type === "binary" ? 1 : item.type === "percentage" ? 100 : item.target
    weight += item.weight
    weighted += item.weight * Math.min(1, Math.max(0, (values[item.key] ?? 0) / target))
  }
  return weight ? Math.floor((weighted / weight) * 100 + 1e-9) : 0
}

export const normalizeName = (value: string) => value.trim().replace(/\s+/g, " ").normalize("NFKC").toLowerCase()
export const mean = (values: number[]) => values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0

export function groupDate(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date)
  const part = (name: string) => parts.find(value => value.type === name)?.value
  return [part("year"), part("month"), part("day")].join("-")
}

export function shiftDate(day: string, offset: number) {
  const date = new Date(day + "T00:00:00Z")
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export function streaks(days: Iterable<string>, today: string) {
  const set = new Set([...days].filter(day => day <= today))
  let best = 0
  let run = 0
  let previous = ""
  for (const day of [...set].sort()) {
    run = previous && shiftDate(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  let cursor = set.has(today) ? today : shiftDate(today, -1)
  let current = 0
  while (set.has(cursor)) { current++; cursor = shiftDate(cursor, -1) }
  return { current, best }
}

export function normalizeResource(input: string) {
  const url = new URL(https.parse(input))
  if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(url.hostname)) return { url: url.href }
  const [, first, second] = url.pathname.split("/")
  const video = url.hostname === "youtu.be" ? first : ["live", "shorts"].includes(first) ? second : url.searchParams.get("v")
  const list = url.searchParams.get("list")
  if (video && /^[\w-]{11}$/.test(video)) return { url: "https://www.youtube.com/watch?v=" + video, video }
  if (list && /^[\w-]{8,100}$/.test(list)) return { url: "https://www.youtube.com/playlist?list=" + list, list }
  throw new Error("Enter a valid YouTube video or playlist link.")
}

export const practiceInput = z.object({
  attempted: z.number().int().min(0).max(100000), correct: z.number().int().min(0),
  incorrect: z.number().int().min(0), unattempted: z.number().int().min(0).max(100000),
}).refine(data => data.correct + data.incorrect === data.attempted)

export function importRows(input: string) {
  const seen = new Set<string>()
  return input.split(/\r?\n/).map(value => value.trim().replace(/\s+/g, " ")).filter(Boolean).map(name => {
    const key = normalizeName(name)
    const duplicate = seen.has(key)
    seen.add(key)
    return { name, duplicate, valid: title.safeParse(name).success }
  })
}

