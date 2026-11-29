"use client"
import { useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

type Point = { label: string; value: number | null }
export function TrendChart({ title, measures }: { title: string; measures: { name: string; points: Point[] }[] }) {
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()
  const measure = measures[index] ?? measures[0]
  const points = measure?.points ?? []
  const available = points.filter(point => point.value !== null)
  return <section className="intel-chart">
    <header><h2>{title}</h2>{measures.length > 1 && <div className="segment-strip" aria-label="Metric">{measures.map((metric, i) => <button key={metric.name} aria-pressed={index === i} onClick={() => setIndex(i)}>{index === i && <motion.span className="segment-active" layoutId={reduced ? undefined : "metric-" + title} transition={{ duration: .24 }} />}{metric.name}</button>)}</div>}</header>
    {available.length === 0 ? <p className="intel-empty">No recorded values for this selection.</p> : <>
      <div className="intel-chart-frame"><ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 12, right: 12, bottom: 5, left: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis width={40} tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip labelStyle={{ color: "var(--ink)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
          <Area type="monotone" dataKey="value" name={measure?.name ?? title} fill="var(--tint)" stroke="var(--accent)" strokeWidth={2} dot={available.length === 1} activeDot={{ r: 5 }} isAnimationActive={reduced === false} animationDuration={500} connectNulls={false} />
        </AreaChart>
      </ResponsiveContainer></div>
      <details><summary>Recorded values ({available.length})</summary><ul className="intel-values">{available.map((row, i) => <li key={i}>{row.label} <strong>{row.value}</strong></li>)}</ul></details>
    </>}
  </section>
}


