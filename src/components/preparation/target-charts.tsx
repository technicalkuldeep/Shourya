"use client"
import { useState } from "react"
import { CalendarCheck } from "lucide-react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useReducedMotion } from "motion/react"
import { timing } from "@/components/motion/tokens"

type Day = { day: string; done: number; total: number }

export function TargetChart({ days }: { days: Day[] }) {
  const [period, setPeriod] = useState(7)
  const reduced = useReducedMotion()
  const visible = days.slice(-period).map(row => ({ ...row, remaining: row.total - row.done, label: row.day.slice(5) }))
  const done = visible.reduce((sum, row) => sum + row.done, 0)
  const total = visible.reduce((sum, row) => sum + row.total, 0)
  return <section className="surface prep-panel phase-chart">
    <div className="prep-heading"><h2>Target performance</h2><div className="segment-strip" aria-label="Chart period">{[7, 30].map(value => <button type="button" key={value} aria-pressed={period === value} onClick={() => setPeriod(value)}>{value} days</button>)}</div></div>
    <p>{total ? done + " of " + total + " targets complete · " + Math.round(100 * done / total) + "%" : "No targets planned in this period."}</p>
    <div className="chart-legend"><span>Completed</span><span>Remaining</span></div>
    {total > 0 ? <div className="target-chart-frame"><ResponsiveContainer width="100%" height="100%">
      <BarChart data={visible} margin={{ left: 0, right: 6, top: 8, bottom: 2 }}>
        <CartesianGrid vertical={false} stroke="currentColor" opacity={0.12} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "currentColor" }} minTickGap={16} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={24} tick={{ fontSize: 11, fill: "currentColor" }} domain={[0, "auto"]} />
        <Tooltip cursor={{ opacity: 0.1 }} contentStyle={{ background: "var(--surface)", color: "var(--ink)", borderRadius: 8 }} />
        <Bar dataKey="done" name="Completed" fill="#527ebc" stackId="targets" maxBarSize={24} isAnimationActive={!reduced} animationDuration={timing.chart * 1000} />
        <Bar dataKey="remaining" name="Remaining" fill="#8794a477" stackId="targets" maxBarSize={24} radius={[3, 3, 0, 0]} isAnimationActive={!reduced} animationDuration={timing.chart * 1000} />
      </BarChart>
    </ResponsiveContainer></div> : <div className="target-chart-empty"><CalendarCheck size={23} aria-hidden="true" /><span>Planned targets will appear here.</span></div>}
    <details><summary>Daily totals</summary><table className="metric-table"><thead><tr><th>Date</th><th>Completed</th><th>Planned</th></tr></thead><tbody>{visible.map(row => <tr key={row.day}><th>{row.day}</th><td>{row.done}</td><td>{row.total}</td></tr>)}</tbody></table></details>
  </section>
}

export function Consistency({ days, current, longest, successful }: { days: Day[]; current: number; longest: number; successful: number }) {
  return <section className="surface prep-panel consistency-panel">
    <h2>Target consistency</h2>
    <p><strong>{current} days</strong> current · <strong>{longest} days</strong> longest · <strong>{successful}</strong> fully completed days</p>
    <div className="target-heatmap" aria-label="Target completion over the last 56 days" role="list">{days.map(row => <span role="listitem" key={row.day} data-level={!row.total ? 0 : row.done === row.total ? 3 : row.done ? 2 : 1} title={row.day + " · " + row.done + " of " + row.total} aria-label={row.day + " · " + row.done + " of " + row.total} />)}</div>
    <small>Last 56 days · Darker blue indicates a greater share of targets completed.</small>
  </section>
}


export function ChapterBreakdown({ chapters, afcat, valid }: {
  chapters: { id: string; name: string; subject: string; percent: number; expected: number | null }[]
  afcat: boolean
  valid: boolean
}) {
  const [query, setQuery] = useState("")
  const [state, setState] = useState("all")
  const needle = query.trim().toLowerCase()
  const rows = chapters.filter(row => (row.name + " " + row.subject).toLowerCase().includes(needle) &&
    (state === "all" || (row.percent === 100) === (state === "complete")))
  return <section className="surface prep-panel chapter-breakdown">
    <div className="prep-heading"><h2>Chapter breakdown</h2><div className="segment-strip" aria-label="Chapter status">
      {[["all", "All"], ["complete", "Completed"], ["remaining", "Remaining"]].map(([value, label]) => <button type="button" aria-pressed={state === value} key={value} onClick={() => setState(value)}>{label}</button>)}
    </div></div>
    <label className="chapter-search">Find a chapter<input type="search" value={query} onChange={event => setQuery(event.currentTarget.value)} /></label>
    <div className="breakdown-scroll" tabIndex={0} role="region" aria-label="Matching chapters">
      <table className="metric-table"><thead><tr><th scope="col">Chapter</th><th scope="col">Progress</th><th scope="col">Expected questions</th>{afcat && <th scope="col">Marks covered</th>}</tr></thead><tbody>{rows.map(row => <tr key={row.id}>
        <th scope="row"><a className="text-link" href={"/dashboard/syllabus/" + row.id}>{row.name}</a><small>{row.subject}</small></th>
        <td>{row.percent}%</td><td>{row.expected ?? "—"}</td>{afcat && <td>{!valid || row.expected === null ? "—" : row.percent === 100 ? Number((row.expected * 3).toFixed(2)) : 0}</td>}
      </tr>)}</tbody></table>
      {!rows.length && <p>No matching chapters.</p>}
    </div>
  </section>
}


