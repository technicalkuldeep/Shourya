"use client"

import { useEffect, useRef, useState } from "react"
import { LayoutGroup, motion, useInView, useMotionValue, useReducedMotion, useSpring } from "motion/react"
import { ChartNoAxesCombined } from "lucide-react"
import dynamic from "next/dynamic"
import type { MetricPoint } from "@/components/charts/study-chart"
import type { Subject } from "@/components/chapters/artwork"
import { timing, layoutSpring } from "@/components/motion/tokens"
import { ChartPlaceholder } from "./chart-placeholder"

const StudyChart = dynamic(() => import("@/components/charts/study-chart").then(module => module.StudyChart), {
  ssr: false,
  loading: ChartPlaceholder,
})

const subjects: Subject[] = ["Mathematics", "English", "Reasoning", "General Knowledge"]

// Adapted from Magic UI Number Ticker. See docs/COMPONENT_REGISTRY.md.
export function Ticker({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const reduced = useReducedMotion()
  const label = useRef<HTMLSpanElement>(null)
  const inView = useInView(label, { once: true })
  const target = useMotionValue(0)
  const spring = useSpring(target, { duration: timing.chart, bounce: 0 })
  useEffect(() => {
    if (inView && reduced === false) target.set(value)
  }, [inView, reduced, target, value])
  useEffect(() => spring.on("change", current => {
    if (reduced === false && label.current) label.current.textContent = String(Number(current.toFixed(decimals)))
  }), [decimals, reduced, spring])
  return <span ref={label}>{value}</span>
}

export function SubjectProgress({ values }: { values?: Record<Subject, number> }) {
  const total = values ? Math.round(subjects.reduce((sum, subject) => sum + values[subject], 0) / subjects.length) : 0
  const reduced = useReducedMotion()
  return <section className="insight-panel subjects-panel" aria-labelledby="subjects-heading">
    <h2 id="subjects-heading">Subject progress</h2>
    <div className="ring-summary">
      <div className="progress-dial" role="img" aria-label={total + "% average subject progress"}>
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--soft)" strokeWidth="6" />
          {total > 0 && <motion.circle cx="50" cy="50" r="44" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round"
            transform="rotate(-90 50 50)" initial={reduced === false ? { pathLength: 0 } : false} animate={{ pathLength: total / 100 }} transition={{ duration: reduced === false ? timing.chart : 0 }} />
          }
        </svg>
        <strong aria-hidden="true"><Ticker value={total} />%</strong>
      </div>
      <div><strong>Overall preparation</strong><p>Average across four subjects</p></div>
    </div>
    <div className="subject-progress">
      {subjects.map(subject => <div key={subject}>
        <div><span>{subject}</span><strong>{values?.[subject] ?? 0}%</strong></div>
        <progress max={100} value={values?.[subject] ?? 0} aria-label={subject + " progress"} />
      </div>)}
    </div>
  </section>
}

export function Analytics({ minutes, scores }: { minutes?: MetricPoint[]; scores?: MetricPoint[] }) {
  const [metric, setMetric] = useState("study")
  const [period, setPeriod] = useState("7")
  const isStudy = metric === "study"
  const points = isStudy ? minutes?.slice(-Number(period)) : scores
  return <section className="insight-panel analytics-panel" aria-labelledby="analytics-heading">
    <div className="analytics-heading">
      <div><h2 id="analytics-heading">Preparation activity</h2><p>{isStudy ? "Time spent studying" : "Scores from recent practice tests"}</p></div>
      {minutes && isStudy && <select aria-label="Study activity date range" value={period} onChange={event => setPeriod(event.target.value)}><option value="7">Last 7 days</option><option value="3">Last 3 days</option></select>}
    </div>
    {minutes ? <>
      <LayoutGroup>
        <div className="metric-switch" aria-label="Preparation metric">
          {["study", "mock"].map(key => <button type="button" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>
            {metric === key && <motion.span layoutId="metric-selection" transition={layoutSpring} className="metric-highlight" />}
            <span>{key === "study" ? "Study time" : "Mock scores"}</span>
          </button>)}
        </div>
      </LayoutGroup>
      <StudyChart key={metric + period} points={points ?? []} unit={isStudy ? "min" : "points"} />
      {!!points?.length && <details className="chart-data"><summary>View chart data</summary><dl>{points.map(point => <div key={point.label}><dt>{point.label}</dt><dd>{point.value} {isStudy ? "min" : "points"}</dd></div>)}</dl></details>}
    </> : <div className="quiet-state"><ChartNoAxesCombined size={22} /><div><strong>No activity recorded</strong><p>Study sessions and mock results will appear here when tracking is available.</p></div></div>}
  </section>
}

