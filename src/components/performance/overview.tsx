import Link from "next/link"
import { ArrowRight, ArrowUpRight, CalendarDays, Flame } from "lucide-react"
import { DefenceImage, type DefencePhotograph } from "@/components/defence"
import { Ticker } from "@/components/dashboard/insights"

export type OverviewExam = { name: string; session?: string; countdown?: string; date?: string; progress: number; photo: DefencePhotograph }
export type OverviewData = {
  date: string; primary?: OverviewExam; secondary?: OverviewExam;
  coverage: number | null; coverageLabel: string; estimateSummary: string;
  streak: number; done: number; total: number;
  academicDone?: number; academicTotal?: number; personalDone?: number; personalTotal?: number;
  subjects: { name: string; id: string; percent: number; done: number; total: number }[];
  history: { day: string; total: number; done: number }[];
}

const demo: OverviewData = {
  date: "Sunday, 29 November 2026",
  primary: { name: "AFCAT", session: "AFCAT 01/2027", countdown: "63 days left", progress: 45, photo: "rafale" },
  secondary: { name: "CDS", session: "CDS I 2027", progress: 23, photo: "cds22" },
  coverage: 42, coverageLabel: "Estimated marks covered", estimateSummary: "28 of 82 chapters estimated",
  streak: 4, done: 3, total: 5,
  subjects: [
    { id: "math", name: "Mathematics", percent: 61, done: 11, total: 23 },
    { id: "reasoning", name: "Reasoning", percent: 54, done: 14, total: 36 },
    { id: "knowledge", name: "General Knowledge", percent: 28, done: 3, total: 14 },
    { id: "english", name: "English", percent: 37, done: 3, total: 9 },
  ],
  history: [5, 4, 5, 5, 4, 6, 5].map((total, index) => ({ day: "2026-11-" + (23 + index), total, done: [3, 1, 0, 5, 4, 6, 3][index] })),
}

export function PreparationOverview({ data = demo, children, concept = "editorial", illustrative = false }: {
  data?: OverviewData; children?: React.ReactNode; concept?: "editorial" | "productivity"; illustrative?: boolean
}) {
  const display = data.total ? Math.round(data.done / data.total * 100) : 0
  const maximum = Math.max(1, ...data.history.map(row => row.total))
  return <div className="briefing" data-concept={concept}>
    <header className="brief-heading"><div><p><CalendarDays size={14} />{data.date}</p><h1>Your preparation<span>.</span></h1></div>{illustrative && <small>Illustrative preparation data</small>}</header>
    {data.primary && <section className="brief-exams" aria-label="Examinations">
      <article className="brief-primary"><DefenceImage photo={data.primary.photo} sizes="(max-width: 768px) 100vw, 950px" priority={!illustrative} />
        <div className="brief-primary-copy"><span className="brief-active">Active examination</span><h2>{data.primary.name}</h2><p>{data.primary.session}{data.primary.countdown && " · " + data.primary.countdown}</p>
          <div className="brief-exam-progress"><progress value={data.primary.progress} max={100} aria-label={data.primary.name + " preparation"} /><span>{data.primary.progress}% prepared</span></div>
        </div>
        {!illustrative && <Link className="brief-image-action" href="/dashboard/exams" aria-label="Manage examinations"><ArrowUpRight size={18} /></Link>}
      </article>
      {data.secondary && <article className="brief-secondary"><div className="brief-secondary-image"><DefenceImage photo={data.secondary.photo} sizes="(max-width: 768px) 100px, 260px" /></div><div><small>Also available</small><h3>{data.secondary.name}</h3><p>{data.secondary.session}</p></div>
        {!illustrative && <Link className="brief-secondary-action" href="/dashboard/exams" aria-label={"View " + data.secondary.name}><ArrowUpRight size={17} /></Link>}</article>}
    </section>}
    <div className="brief-main">
      <section className="brief-agenda">
        <header><div><h2>Today’s productivity</h2><p>{data.done} of {data.total} completed · {data.total - data.done} remaining</p>{data.academicTotal !== undefined && <small>Academic: {data.academicDone} / {data.academicTotal} · Personal: {data.personalDone} / {data.personalTotal}</small>}</div><div className="brief-goal" role="img" aria-label={display + "% complete"} style={{ "--goal": display + "%" } as React.CSSProperties}><strong>{display}%</strong></div></header>
        {children ?? (illustrative ? <div className="brief-demo-tasks"><div><small>Mathematics · Percentage</small><p>✓ Watch YouTube lecture</p><p>✓ Revise notes</p><p>○ Practice on Testbook</p></div><div><small>Reasoning · Blood Relation</small><p>✓ Practice questions from notes</p><p>○ Solve previous-year questions</p></div></div> : <p className="brief-empty">No targets planned for this examination today.</p>)}
        {!illustrative && <Link href="/dashboard/planner#target-builder" className="brief-planner">Plan today’s study <ArrowRight size={16} /></Link>}
      </section>
      <aside className="brief-insights" aria-label="Preparation insights">
        <div className="brief-numbers"><div><span>{data.coverageLabel}</span><strong>{data.coverage === null ? "—" : <Ticker value={data.coverage} decimals={2} />}</strong><small>{data.estimateSummary}</small></div><div><span><Flame size={14} /> Target streak</span><strong><Ticker value={data.streak} /> <small>days</small></strong><small>Across all targets</small></div></div>
        <section className="brief-subjects"><header><h2>Subject preparation</h2>{!illustrative && <Link href="/dashboard/syllabus" aria-label="View syllabus"><ArrowUpRight size={16} /></Link>}</header>
          {data.subjects.map(row => <div key={row.id}><span>{row.name}</span><strong>{row.percent}%</strong><progress max={100} value={row.percent} aria-label={row.name + " preparation"} /><small>{row.done} / {row.total} chapters completed</small></div>)}
        </section>
        <section className="brief-week"><header><h2>Last 7 days</h2>{!illustrative && <Link href="/dashboard/journal" aria-label="View study history"><ArrowUpRight size={16} /></Link>}</header>
          <div className="brief-bars">{data.history.map(row => <div key={row.day} title={row.day + " · " + row.done + " of " + row.total} role="img" aria-label={row.day + " · " + row.done + " of " + row.total}>
            <div className="brief-bar-track"><div style={{ height: row.total / maximum * 100 + "%" }}><span style={{ height: (row.total ? row.done / row.total : 0) * 100 + "%" }} /></div></div><small>{row.day.slice(-2)}</small>
          </div>)}</div><p>Completed / planned · {data.history.filter(row => row.total && row.total === row.done).length} fully completed days</p>
        </section>
      </aside>
    </div>
  </div>
}

