"use client"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useReducedMotion } from "motion/react"
import { useId } from "react"
import { timing } from "@/components/motion/tokens"

export type MetricPoint = { label: string; value: number }

export function StudyChart({ points, unit }: { points: MetricPoint[]; unit: string }) {
  const reduced = useReducedMotion()
  const fillId = useId()
  return <div className="chart">
    <ResponsiveContainer width="100%" height={205} minWidth={0}>
      <AreaChart data={points} margin={{ top: 12, right: 12, bottom: 0, left: 0 }} accessibilityLayer>
        <defs><linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--accent)" stopOpacity={.22} /><stop offset="1" stopColor="var(--accent)" stopOpacity={.015} /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
        <YAxis width={27} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
        <Tooltip formatter={value => [value + " " + unit, "Recorded"]} cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }} contentStyle={{ background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: 10, boxShadow: "var(--shadow)", fontSize: 13 }} />
        <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2.5} fill={`url(#${fillId})`} activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={reduced === false} animationDuration={timing.chart * 1000} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
}
