import config from "@/config/phase21.json"
import { progress, type Activity } from "./rules"

export function countdown(today: string, date: string) {
  if (!date) return "To be announced"
  const days = (Date.parse(date) - Date.parse(today)) / 86400000
  return days === 0 ? "Exam day" : days < 0 ? "Exam concluded" : days + (days === 1 ? " day left" : " days left")
}

export function activityResource(key: string, name: string) {
  return config.activities.find(row => row[0] === key || row[1] === name)?.slice(2) ?? []
}

type LinkRow = { id: string; name: string; chapter: string; data: Record<string, unknown> }
export function inheritedResources(rows: LinkRow[], chapter: string, subject: string, type?: string) {
  const matches = rows.filter(row => typeof row.data.url === "string" && (!type || row.data.resourceType === type))
  const local = matches.filter(row => row.chapter === chapter)
  const urls = new Set(local.map(row => row.data.url))
  return [...local, ...matches.filter(row => !row.chapter && row.data.subject === subject && !urls.has(row.data.url))]
}

export function effectiveProgress(activities: Activity[], manual: Record<string, number>, completed: Set<string>) {
  const values = { ...manual }
  for (const item of activities) {
    if (completed.has(item.key)) {
      values[item.key] = Math.max(values[item.key] ?? 0, item.type === "percentage" ? 100 : item.type === "binary" ? 1 : item.target)
    }
  }
  return { values, percent: progress(activities, values) }
}

export function normalizedWeights(subjects: string[], preferences: Record<string, { weight?: number }>) {
  const weights = subjects.map(subject => preferences[subject]?.weight ?? 1)
  const total = weights.reduce((sum, value) => sum + value, 0)
  return weights.map(weight => total ? weight / total : 1 / subjects.length)
}
