import "server-only"
import { applyChapterOrder } from "./chapter-order"
import { requireAccount } from "@/lib/auth/guards"
import { groupDate, shiftDate, streaks } from "@/lib/preparation/rules"
import { preparationStore, listRecords, sharedOwner } from "./store"

export async function workspace() {
  const account = await requireAccount()
  const owner = account._id.toString()
  const db = await preparationStore()
  const profile = await db.findOne({ owner, kind: "profile" }).lean()
  const timezone = account.preferences.timezone
  const today = groupDate(new Date(), timezone)
  return { account, owner, db, profile, timezone, today, preparationStart: account.preparationStartDate }
}

export async function catalogue() {
  const [exams, variants, subjects, categories, chapters, illustrations, providers, mappings] = await Promise.all(
    ["exam", "variant", "subject", "category", "chapter", "illustration", "provider", "mapping"].map(kind => listRecords(sharedOwner, { kind, archived: false }, 1000)),
  )
  return { exams, variants, subjects, categories, chapters: applyChapterOrder(chapters, subjects), illustrations, providers, mappings }
}

export async function analytics(owner: string, today: string, period = 30, preparationStart?: string) {
  const db = await preparationStore()
  const from = (day: string) => preparationStart && preparationStart > day ? preparationStart : day
  const start = from(shiftDate(today, -29))
  const [study, practice, objectives, days, recent] = await Promise.all([
    db.aggregate<{ _id: string; minutes: number }>([
      { $match: { owner, kind: "session", archived: false, "data.state": "finished", day: { $gte: start, $lte: today } } },
      { $group: { _id: "$day", minutes: { $sum: "$data.minutes" } } },
    ]),
    db.aggregate<{ _id: string; attempted: number; correct: number }>([
      { $match: { owner, kind: "practice", archived: false, day: { $gte: from(shiftDate(today, 1 - period)), $lte: today } } },
      { $group: { _id: "$day", attempted: { $sum: "$data.attempted" }, correct: { $sum: "$data.correct" } } },
    ]),
    db.countDocuments({ owner, kind: "objective", archived: false, day: { $eq: today, ...(preparationStart ? { $gte: preparationStart } : {}) }, "data.percent": 100 }),
    db.distinct("day", { owner, archived: false, ...(preparationStart ? { day: { $gte: preparationStart, $lte: today } } : {}), $or: [
      { kind: "session", "data.state": "finished", "data.minutes": { $gte: 1 } },
      { kind: "practice", "data.attempted": { $gt: 0 } },
      { kind: "event", "data.type": { $in: ["Chapter checklist completed", "Resource completed"] } },
    ] }),
    preparationStart ? db.find({ owner, kind: "event", day: { $gte: preparationStart, $lte: today } }).sort({ createdAt: -1 }).limit(8).lean() : listRecords(owner, { kind: "event" }, 8),
  ])
  const attempts = practice.reduce((sum, row) => sum + row.attempted, 0)
  const correct = practice.reduce((sum, row) => sum + row.correct, 0)
  const byDate = new Map(study.map(row => [row._id, row.minutes]))
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(today, index - 6)
    return { label: date.slice(5), value: byDate.get(date) ?? 0 }
  })
  const qualifying = new Set(days as string[])
  return {
    attempts, accuracy: attempts ? Math.round(correct / attempts * 100) : 0, objectives, recent, week, todayMinutes: byDate.get(today) ?? 0,
    weeklyMinutes: week.reduce((sum, row) => sum + row.value, 0),
    monthlyMinutes: study.filter(row => row._id >= shiftDate(today, -29)).reduce((sum, row) => sum + row.minutes, 0),
    consistency: Array.from({ length: 56 }, (_, index) => qualifying.has(shiftDate(today, index - 55)) ? 3 : 0),
    ...streaks(qualifying, today),
  }
}

