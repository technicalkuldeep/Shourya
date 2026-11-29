import Link from "next/link"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { calendarDays } from "@/lib/preparation/performance"
import { dateKey, shiftDate } from "@/lib/preparation/rules"
import { preparationFrom, targetStreak } from "@/lib/preparation/phase22"
import { workspace } from "@/services/preparation/read"
import { mockRecords } from "@/services/preparation/performance"
import { sharedOwner } from "@/services/preparation/store"

export async function HistoricalCalendar({ month, day, historical = false }: { month?: string; day?: string; historical?: boolean }) {
  const ws = await workspace()
  const start = dateKey.safeParse((month ?? "") + "-01").data ?? ws.today.slice(0, 7) + "-01"
  const periodStart = historical ? undefined : ws.preparationStart
  const monthKey = start.slice(0, 7)
  const days = calendarDays(monthKey)
  const end = days[days.length - 1]
  const selected = dateKey.safeParse(day).data?.startsWith(monthKey) ? day! : ws.today.startsWith(monthKey) ? ws.today : start
  const [rows, tests, subjects, streakRows] = await Promise.all([
    ws.db.find({ owner: ws.owner, kind: "objective", "data.state": { $ne: "cancelled" },
      $or: [{ day: { $gte: start, $lte: end } }, { "data.completedDay": selected }, { "data.missedDays": { $elemMatch: { $gte: start, $lte: end } } }] }).sort({ day: 1 }).lean(),
    mockRecords(ws.owner, { start: preparationFrom(start, periodStart), end }),
    ws.db.find({ owner: sharedOwner, kind: "subject" }).select({ id: 1, name: 1 }).lean(),
    ws.db.aggregate<{ _id: string; total: number; done: number }>([
      { $match: { owner: ws.owner, kind: "objective", "data.state": { $ne: "cancelled" }, day: { $lte: ws.today } } },
      { $project: {
        planned: { $setUnion: [{ $ifNull: ["$data.missedDays", []] }, { $cond: [
          { $or: [{ $eq: ["$archived", false] }, { $gt: ["$data.removedDay", "$day"] }] }, ["$day"], [],
        ] }] },
        day: 1, percent: "$data.percent", completed: "$data.completedDay",
      } },
      { $unwind: "$planned" },
      { $match: { planned: { $lte: ws.today, ...(periodStart ? { $gte: periodStart } : {}) } } },
      { $group: { _id: "$planned", total: { $sum: 1 }, done: { $sum: { $cond: [
        { $and: [{ $eq: ["$planned", "$day"] }, { $eq: ["$percent", 100] }, { $lte: [{ $ifNull: ["$completed", "$day"] }, "$day"] }] }, 1, 0,
      ] } } } },
    ]),
  ])
  const entries = new Map<string, { name: string; chapter: string; subject: string; done: boolean; completed?: string; moved?: boolean }[]>()
  for (const row of rows) {
    const subject = String(row.data.subject ?? "")
    const completed = typeof row.data.completedDay === "string" ? row.data.completedDay : undefined
    const item = { name: row.name, chapter: row.chapter, subject, done: row.data.percent === 100, completed }
    const add = (key: string, entry: typeof item & { moved?: boolean }) => {
      if (!periodStart || key >= periodStart) entries.set(key, [...(entries.get(key) ?? []), entry])
    }
    for (const previous of new Set((row.data.missedDays ?? []) as string[])) {
      if (previous !== row.day) add(previous, { ...item, done: false, completed: undefined, moved: true })
    }
    if (!row.archived || typeof row.data.removedDay === "string" && row.data.removedDay > row.day) add(row.day, item)
  }
  const totals = (key: string) => {
    const items = entries.get(key) ?? []
    return { day: key, total: items.length, done: items.filter(item => item.done && (!item.completed || item.completed <= key)).length }
  }
  const monthRows = days.map(totals)
  const planned = monthRows.reduce((sum, row) => sum + row.total, 0)
  const done = monthRows.reduce((sum, row) => sum + row.done, 0)
  const streak = targetStreak(streakRows.map(row => ({ ...row, day: row._id })), ws.today)
  const picked = entries.get(selected) ?? []
  const completedHere = rows.filter(row => (!periodStart || row.day >= periodStart) && row.data.completedDay === selected && row.day !== selected && row.data.percent === 100)
  const ids = [...new Set([...picked, ...completedHere].map(row => row.chapter).filter(Boolean))]
  const chapters = await ws.db.find({ owner: sharedOwner, kind: "chapter", id: { $in: ids } }).select({ id: 1, name: 1, "data.subject": 1 }).lean()
  const previous = shiftDate(start, -1).slice(0, 7)
  const next = shiftDate(end, 1).slice(0, 7)
  const offset = (new Date(start + "T00:00:00Z").getUTCDay() + 6) % 7
  const label = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(start))
  const href = (value: string) => "/dashboard/journal?month=" + value + (historical ? "&period=all" : "")
  return <div className="intel-workspace">
    <header className="intel-heading"><div><small>Your preparation</small><h1>Study History</h1><p>See what you planned, what you finished, and when you studied.</p></div><div className="prep-links">{ws.preparationStart && <Link className="text-link" href={"/dashboard/journal?month=" + monthKey + "&day=" + selected + (historical ? "" : "&period=all")}>{historical ? "Current preparation period" : "All history"}</Link>}<Link className="text-link" href="/dashboard/journal?advanced=1">Private journal</Link></div></header>
    <dl className="intel-metrics"><div><dt>Days planned</dt><dd>{monthRows.filter(row => row.total > 0).length}</dd></div><div><dt>Fully completed days</dt><dd>{monthRows.filter(row => row.day <= ws.today && row.total > 0 && row.total === row.done).length}</dd></div><div><dt>Targets completed</dt><dd>{done} / {planned}</dd></div><div><dt>Target streak</dt><dd>{streak.current} days</dd><small>{streak.longest} days longest overall</small></div></dl>
    <div className="intel-calendar-layout"><section className="intel-segment">
      <header className="intel-heading"><h2>{label}</h2><nav aria-label="Calendar months" className="prep-links"><Link className="icon-button" href={href(previous)} aria-label="Previous month"><ChevronLeft size={17} /></Link><Link className="icon-button" href={href(next)} aria-label="Next month"><ChevronRight size={17} /></Link></nav></header>
      <div className="intel-calendar">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(name => <small key={name}>{name}</small>)}
        {Array.from({ length: offset }, (_, i) => <span key={i} aria-hidden="true" />)}
        {monthRows.map(row => {
          const status = row.day > ws.today ? "Future" : !row.total ? "No targets planned" : row.done === row.total ? "All targets completed" : row.done ? "Partially completed" : "No targets completed"
          return <Link key={row.day} href={href(monthKey) + "&day=" + row.day} aria-current={row.day === selected ? "date" : undefined} data-level={row.day > ws.today ? "future" : !row.total ? "none" : row.done === row.total ? "full" : row.done ? "partial" : "open"} aria-label={row.day + " · " + status + " · " + row.done + " of " + row.total} title={status}>
            <strong>{Number(row.day.slice(-2))}</strong><small>{row.total > 0 ? row.done + "/" + row.total : row.day > ws.today ? "·" : "—"}</small>
          </Link>
        })}
      </div>
      <p className="intel-calendar-key">Completed / planned · — No plan · · Future</p>
    </section><section className="intel-segment" aria-label="Selected date">
      <h2><CalendarDays size={18} /> {new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" }).format(new Date(selected))}</h2>
      <p className="intel-calendar-key">{totals(selected).done} / {totals(selected).total} targets completed by the planned date</p>
      {!picked.length && <p className="intel-empty">No targets planned for this date.</p>}
      {picked.map((item, i) => {
        const chapter = chapters.find(row => row.id === item.chapter)
        const subject = subjects.find(row => row.id === (item.subject || chapter?.data.subject))
        return <div className="intel-day-row" key={i}><strong>{item.name}</strong><small>{[subject?.name, chapter?.name].filter(Boolean).join(" · ")}</small><span>{item.moved ? "Rescheduled after deadline" : item.done ? "Completed" + (item.completed && item.completed !== selected ? " " + item.completed : "") : "Unfinished"}</span></div>
      })}
      {!!completedHere.length && <><h3>Completed on this date</h3>{completedHere.map(row => <div key={row.id} className="intel-day-row"><strong>{row.name}</strong><small>{chapters.find(item => item.id === row.chapter)?.name}</small><span>Planned {row.day}</span></div>)}</>}
      <h3>Mock tests</h3>
      {tests.filter(row => row.day === selected).map(row => <div className="intel-day-row" key={row.id}><strong>{row.title}</strong><span>{row.obtained} / {row.maximum}</span></div>)}
      {!tests.some(row => row.day === selected) && <p>No tests recorded.</p>}
    </section></div>
  </div>
}

