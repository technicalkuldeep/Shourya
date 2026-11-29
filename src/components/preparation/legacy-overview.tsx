import Link from "next/link"
import { DefenceImage } from "@/components/defence"
import { ExamCards } from "@/components/dashboard/overview"
import { StudyChart } from "@/components/charts/study-chart"
import { Artwork, mappedChapters, Stats, WorkspaceShortcuts } from "@/components/preparation/workspaces"
import { analytics, catalogue, workspace } from "@/services/preparation/read"
import { listRecords } from "@/services/preparation/store"
import { photos } from "@/config/preparation"
import { mean } from "@/lib/preparation/rules"

export default async function Dashboard() {
  const [{ account, owner, today, timezone, profile }, library] = await Promise.all([workspace(), catalogue()])
  const [metrics, objectives, progressRows] = await Promise.all([
    analytics(owner, today, 30, account.preparationStartDate), listRecords(owner, { kind: "objective", day: today, archived: false }, 30),
    listRecords(owner, { kind: "progress" }, 1000),
  ])
  const progress = new Map(progressRows.map(row => [row.chapter, Number(row.data.percent ?? 0)]))
  const active = (profile?.data.selections ?? []) as string[]
  const exams = active.flatMap(key => {
    const variant = library.variants.find(item => item.id === key)
    const exam = library.exams.find(item => item.id === (variant?.data.exam ?? key))
    if (!exam) return []
    const cover = variant?.data.cover ?? exam.data.cover
    const photo = photos.find(item => item === cover)
    const ids = mappedChapters(library, key)
    const chapters = library.chapters.filter(row => ids.has(row.id))
    return [{
      code: exam.name + (variant ? " · " + variant.name : ""), name: String(exam.data.description || "Configured preparation"),
      photo, date: String(variant?.data.date ?? exam.data.date ?? ""), progress: chapters.length ? mean(chapters.map(row => progress.get(row.id) ?? 0)) : undefined,
      status: chapters.length ? undefined : "No mapped chapters",
    }]
  })
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: timezone }).format(new Date())
  return <div className="overview prep-stack">
    <section className="welcome"><div className="welcome-copy"><p className="eyebrow">{date}</p><h1>Welcome, {account.name.split(/\s+/)[0]}.</h1><p>{profile?.data.target ? "Daily target · " + String(profile.data.target) + " min" : "Your preparation workspace."}</p></div><div className="welcome-photo"><DefenceImage photo="flight" sizes="25vw" priority /></div></section>
    <div className="preparation-grid"><section><div className="editorial-head"><h2>Today’s objectives</h2><Link className="text-link" href="/dashboard/planner">Open planner</Link></div>
      {!objectives.length ? <div className="surface prep-panel"><p>Nothing scheduled today.</p><Link className="text-link" href="/dashboard/planner">Plan a study objective</Link></div> :
        <div className="prep-chapter-grid">{objectives.map(row => {
          const chapter = library.chapters.find(item => item.id === row.chapter)
          return <Link className="surface prep-chapter grid" href={chapter ? "/dashboard/syllabus/" + chapter.id : "/dashboard/planner"} key={row.id}>
            {chapter && <Artwork row={chapter} library={library} />}<div><small>{chapter?.name ?? "Personal task"}</small><h3>{row.name}</h3>
              <progress max={100} value={Number(row.data.percent ?? 0)} aria-label="Objective completion" /><span>{String(row.data.percent)}%</span></div></Link>
        })}</div>}
    </section><section className="insight-panel subjects-panel"><h2>Subject progress</h2><div className="subject-progress">
      {!library.subjects.length && <p>Subjects appear when your administrator adds them.</p>}
      {library.subjects.map(subject => {
        const values = library.chapters.filter(chapter => chapter.data.subject === subject.id).map(chapter => progress.get(chapter.id) ?? 0)
        return <div key={subject.id}><div><Link href={"/dashboard/syllabus?subject=" + subject.id}>{subject.name}</Link><strong>{mean(values)}%</strong></div>
          <progress max={100} value={mean(values)} aria-label={subject.name + " preparation"} /><small>{values.filter(value => value === 100).length} of {values.length} complete</small></div>
      })}
    </div></section></div>
    <section><div className="editorial-head"><h2>My examinations</h2><Link className="text-link" href="/dashboard/exams">Manage selection</Link></div>
      {exams.length ? <ExamCards exams={exams} /> : <div className="surface prep-panel"><p>Choose an examination to see progress across its configured chapters.</p><Link className="text-link" href="/dashboard/exams">Choose exams</Link></div>}
    </section>
    <Stats metrics={metrics} />
    <div className="analysis-grid"><section className="insight-panel"><h2>Study time · Last 7 days</h2><StudyChart points={metrics.week} unit="min" /></section>
      <section className="insight-panel"><h2>Study consistency</h2><p>Last 8 weeks</p>
        <div className="heatmap" role="img" aria-label={metrics.consistency.filter(Boolean).length + " study days in the last eight weeks"}>{metrics.consistency.map((level, index) => <span key={index} data-level={level} />)}</div>
      </section>
    </div>
    <section className="surface prep-panel"><div className="prep-heading"><h2>Recent activity</h2><Link className="text-link" href="/dashboard/journal">Study journal</Link></div>
      {!metrics.recent.length && <p>Your completed work will appear here.</p>}
      {metrics.recent.map(row => <div key={row.id} className="prep-record"><strong>{String(row.data.type)}</strong><p>{row.name} · {row.day}</p></div>)}
    </section><WorkspaceShortcuts />
    <footer className="dashboard-footer"><Link href="/credits">Photo credits</Link></footer>
  </div>
}
