import Link from "next/link"
import { CalendarDays, MoveUpRight, RotateCcw } from "lucide-react"
import type { Subject } from "@/components/chapters/artwork"
import type { MetricPoint } from "@/components/charts/study-chart"
import { DefenceImage, type DefencePhotograph } from "@/components/defence"
import { Objectives, type Objective } from "./objectives"
import { Analytics, SubjectProgress } from "./insights"

export type OverviewData = {
  objectives: Objective[]
  subjectProgress: Record<Subject, number>
  minutes: MetricPoint[]
  scores: MetricPoint[]
  consistency: number[]
  streak: number
  best: number
}

type Exam = {
  code: string; name: string; photo?: DefencePhotograph; entry?: "IMA" | "OTA" | "INA" | "AFA"
  date?: string; countdown?: string; status?: string; progress?: number; subjects?: string[]; objective?: string
}

export function ExamCards({ exams = [
  { code: "AFCAT", name: "Air Force Common Admission Test", photo: "garuda" },
  { code: "CDS", name: "Combined Defence Services", photo: "ima", entry: "IMA" },
] }: { exams?: Exam[] }) {
  return <div className="exam-grid">{exams.map(exam => <article className="exam-card" key={exam.code + (exam.entry ?? "")}>
    {exam.photo && <DefenceImage photo={exam.photo} sizes="(max-width: 650px) 100vw, 36vw" />}
    <div className="exam-copy"><small>{exam.status ?? exam.date ?? "Schedule pending"}{exam.countdown && " · " + exam.countdown}</small>
      <h3>{exam.code}</h3><p>{exam.name}</p>
      {exam.progress !== undefined && <progress max={100} value={exam.progress} aria-label={exam.code + " preparation"} />}
      {exam.subjects?.length ? <small>{exam.subjects.join(" · ")}</small> : null}
      {exam.objective && <small>{exam.objective}</small>}
    </div>
  </article>)}</div>
}

function Consistency({ data }: { data?: OverviewData }) {
  return <section className="insight-panel consistency-panel" aria-labelledby="consistency-heading">
    <div><h2 id="consistency-heading">Study consistency</h2><p>Last 8 weeks</p></div>
    <div className="streaks">
      <div><strong>{data?.streak ?? 0}<span> days</span></strong><small>Current streak</small></div>
      <div><strong>{data?.best ?? 0}<span> days</span></strong><small>Personal best</small></div>
    </div>
    <div className="heatmap" role="img" aria-label={data ? "Illustrative study activity over 56 days" : "No activity in the last 56 days"}>
      {Array.from({ length: 56 }, (_, index) => <span key={index} data-level={data?.consistency[index] ?? 0} />)}
    </div>
    <div className="heat-legend" aria-hidden="true">Less {[0, 1, 2, 3, 4].map(level => <i key={level} data-level={level} />)} More</div>
  </section>
}

export function Overview({ name, timezone, data }: { name: string; timezone: string; data?: OverviewData }) {
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: timezone }).format(new Date())
  return <div className="overview">
    {data && <div className="preview-notice"><strong>Development preview</strong><span>Illustrative preparation data</span><Link href="/login">Back to sign in</Link></div>}
    <section className="welcome">
      <div className="welcome-copy"><p className="eyebrow">{date}</p><h1>Welcome, {name.split(/\s+/)[0]}.</h1><p>{data ? "Here’s what’s on your study schedule." : "Your AFCAT and CDS preparation workspace."}</p></div>
      <div className="welcome-photo"><DefenceImage photo="flight" sizes="(max-width: 600px) 24vw, 22vw" priority /></div>
    </section>
    <div className="preparation-grid">
      {data ? <Objectives items={data.objectives} /> : <section aria-labelledby="objectives-title" className="objectives-section">
        <div className="editorial-head"><div><h2 id="objectives-title">Today’s objectives</h2><p>Your daily study plan</p></div></div>
        <div className="quiet-state objectives-empty"><CalendarDays size={25} /><div><strong>Nothing scheduled today</strong><p>Daily objectives will appear here when the planner opens.</p><Link className="text-link" href="/dashboard/planner">Daily Planner</Link></div></div>
      </section>}
      <SubjectProgress values={data?.subjectProgress} />
    </div>
    <section aria-labelledby="exam-title" className="examinations">
      <div className="editorial-head"><h2 id="exam-title">Examinations</h2>{!data && <Link className="text-link" href="/dashboard/exams">My Exams</Link>}</div><ExamCards />
    </section>
    <div className="analysis-grid">
      <Analytics minutes={data?.minutes} scores={data?.scores} />
      <Consistency data={data} />
    </div>
    <section className="revision-strip" aria-labelledby="revision-heading">
      <span className="revision-icon"><RotateCcw size={20} /></span>
      <div><h2 id="revision-heading">Upcoming revision</h2><p>No reviews due. Scheduled reviews will appear here once revisions open.</p></div>
      {!data && <Link className="text-link" href="/dashboard/revisions">Revision Centre <MoveUpRight size={14} /></Link>}
    </section>
    {!data && <nav className="workspace-shortcuts" aria-label="Quick access"><Link href="/dashboard/planner">Daily Planner <MoveUpRight size={14} /></Link><Link href="/dashboard/syllabus">Syllabus <MoveUpRight size={14} /></Link><Link href="/dashboard/resources">Resource Library <MoveUpRight size={14} /></Link></nav>}
    <footer className="dashboard-footer"><Link href="/credits">Photo credits</Link></footer>
  </div>
}
