import Link from "next/link"
import { activityBreakdown, ratio } from "@/lib/preparation/performance"
import { preparationFrom } from "@/lib/preparation/phase22"
import { shiftDate } from "@/lib/preparation/rules"
import { targetWorkspace } from "@/services/preparation/targets"
import { mockRecords } from "@/services/preparation/performance"
import { TrendChart } from "./trend"

export async function ActivityAnalytics({ query }: { query: Record<string, string | undefined> }) {
  const ws = await targetWorkspace()
  const exam = ws.exams.find(row => row.id === query.exam) ?? ws.active
  const chapters = ws.forExam(exam, exam ? ws.variantFor(exam.id) : undefined)
  const subject = ws.library.subjects.find(row => row.id === query.subject && chapters.some(chapter => chapter.subject === row.id))
  const eligible = subject ? chapters.filter(row => row.subject === subject.id) : chapters
  const period = ["7", "30", "90", "all"].includes(query.period ?? "") ? query.period! : "30"
  const requestedStart = period === "all" ? undefined : shiftDate(ws.today, 1 - Number(period))
  const start = preparationFrom(requestedStart, ws.preparationStart)
  const params = new URLSearchParams({ view: "activity", ...(exam ? { exam: exam.id } : {}), ...(subject ? { subject: subject.id } : {}), period })
  const [tests, targets, activityDays, completions] = await Promise.all([
    mockRecords(ws.owner, { exam: exam?.id, start, end: ws.today }),
    ws.db.aggregate<{ _id: string; planned: number; done: number }>([
      { $match: { owner: ws.owner, kind: "objective", archived: false, "data.state": { $ne: "cancelled" }, chapter: { $in: eligible.map(row => row.id) }, day: { ...(start ? { $gte: start } : {}), $lte: ws.today } } },
      { $group: { _id: "$day", planned: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ["$data.percent", 100] }, 1, 0] } } } },
      { $sort: { _id: -1 } }, { $limit: 366 },
    ]),
    ws.db.aggregate<{ _id: { day: string; activity: string }; count: number }>([
      { $match: { owner: ws.owner, kind: "objective", archived: false, "data.targetActivity": true, "data.percent": 100, "data.state": { $ne: "cancelled" },
        chapter: { $in: eligible.map(row => row.id) }, "data.completedDay": { $type: "string", ...(start ? { $gte: start } : {}), $lte: ws.today } } },
      { $group: { _id: { day: "$data.completedDay", activity: "$data.activity", chapter: "$chapter" } } },
      { $group: { _id: { day: "$_id.day", activity: "$_id.activity" }, count: { $sum: 1 } } },
      { $sort: { "_id.day": -1 } }, { $limit: 3000 },
    ]),
    ws.db.aggregate<{ _id: string; count: number }>([
      { $match: { owner: ws.owner, kind: "event", "data.type": "Chapter checklist completed", chapter: { $in: eligible.map(row => row.id) }, day: { ...(start ? { $gte: start } : {}), $lte: ws.today } } },
      { $group: { _id: { day: "$day", chapter: "$chapter" } } },
      { $group: { _id: "$_id.day", count: { $sum: 1 } } }, { $sort: { _id: -1 } }, { $limit: 366 },
    ]),
  ])
  const href = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    if (name === "exam") next.delete("subject")
    if (value) next.set(name, value)
    else next.delete(name)
    return "/dashboard/analytics?" + next
  }
  const activity = activityBreakdown(eligible)
  const trends = [...targets].reverse()
  const grouped = (monthly: boolean) => {
    const buckets = new Map<string, { done: number; planned: number }>()
    for (const row of trends) {
      const label = monthly ? row._id.slice(0, 7) : shiftDate(row._id, -((new Date(row._id).getUTCDay() + 6) % 7))
      const total = buckets.get(label) ?? { done: 0, planned: 0 }
      total.done += row.done
      total.planned += row.planned
      buckets.set(label, total)
    }
    return [...buckets].map(([label, row]) => ({ label, value: ratio(row.done, row.planned) }))
  }
  return <section className="intel-workspace">
    <header className="intel-heading"><div><small>Preparation analytics</small><h1>Activity breakdown</h1><p>Compare the work you’ve completed across your applicable checklists.</p></div><Link className="text-link" href="/dashboard/analytics">Preparation coverage</Link></header>
    <form className="intel-filters"><input type="hidden" name="view" value="activity" /><input type="hidden" name="period" value={period} />
      <label>Examination<select name="exam" defaultValue={exam?.id}>{ws.exams.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label>
      <label>Subject<select name="subject" defaultValue={subject?.id ?? ""}><option value="">All applicable subjects</option>{ws.library.subjects.filter(row => chapters.some(chapter => chapter.subject === row.id)).map(row => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label><button className="secondary-button compact-control">Apply filters</button>
    </form>
    <section className="intel-segment"><h2>Checklist activities</h2>
      {activity.map(row => <div className="intel-activity" key={row.key}><div><strong>{row.name}</strong><small>{row.done} of {row.total} applicable · {row.total - row.done} remaining</small></div><progress value={row.done} max={row.total} aria-label={row.name} /><strong>{ratio(row.done, row.total)}%</strong></div>)}
      {!eligible.length && <p className="intel-empty">No applicable chapters for this selection.</p>}
    </section>
    <nav className="segment-strip" aria-label="Analytics period">{[["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["all", "All time"]].map(([value, label]) => <Link key={value} href={href("period", value)} aria-current={period === value ? "page" : undefined}>{label}</Link>)}</nav>
    {period === "all" && <p>Showing the latest 366 recorded days and up to 500 mock results.</p>}
    <div className="intel-calendar-layout">
      <TrendChart title="Target history" measures={[{ name: "Completion %", points: trends.map(row => ({ label: row._id, value: ratio(row.done, row.planned) })) }, { name: "Weekly %", points: grouped(false) }, { name: "Monthly %", points: grouped(true) }, { name: "Completed", points: trends.map(row => ({ label: row._id, value: row.done })) }, { name: "Planned", points: trends.map(row => ({ label: row._id, value: row.planned })) }]} />
      <TrendChart title="Recorded chapter completions" measures={[{ name: "Chapter events", points: [...completions].reverse().map(row => ({ label: row._id, value: row.count })) }]} />
    </div>
    <p className="intel-calendar-key">Chapter history uses stored checklist completion events. Earlier work without a recorded event is absent.</p>
    <TrendChart title="Recorded target activities" measures={activity.filter(row => activityDays.some(day => day._id.activity === row.key)).map(row => ({
      name: row.name, points: activityDays.filter(day => day._id.activity === row.key).reverse().map(day => ({ label: day._id.day, value: day.count })),
    }))} />
    <TrendChart title="Mock test performance" measures={[{ name: "Full-length score %", points: tests.filter(row => row.type === "Full-length").reverse().map(row => ({ label: row.day, value: ratio(row.obtained, row.maximum) })) }]} />
  </section>
}




