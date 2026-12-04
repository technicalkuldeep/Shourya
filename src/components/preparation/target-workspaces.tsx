import Link from "next/link"
import { notFound } from "next/navigation"
import { ChapterArtwork, type Subject } from "@/components/chapters/artwork"
import { coverage, examCode, preparationFrom, targetStreak } from "@/lib/preparation/phase22"
import { PreparationOverview } from "@/components/performance/overview"
import { Ticker } from "@/components/dashboard/insights"
import { TargetChart, Consistency, ChapterBreakdown } from "./target-charts"
import { DefenceImage } from "@/components/defence"
import { targetAction } from "@/app/dashboard/target-actions"
import { preparationAction } from "@/app/dashboard/preparation-actions"
import { targetWorkspace } from "@/services/preparation/targets"
import { dateKey, mean, shiftDate } from "@/lib/preparation/rules"
import { activityResource, countdown, inheritedResources } from "@/lib/preparation/phase21"
import type { PreparationRecord } from "@/models/preparation"
import { SaveForm } from "./forms"
import { TargetCompletion } from "./target-completion"
import { AddTargets } from "./add-targets"
import { Artwork, ChapterWorkspace } from "./workspaces"
import { PersonalTargets } from "./personal-targets"
import { listPersonalTargets } from "@/services/personal-targets"
import { dailyProgress } from "@/lib/preparation/personal-targets"
import { DailyProductivity } from "./daily-productivity"

type Workspace = Awaited<ReturnType<typeof targetWorkspace>>
const gkScope: Record<string, string> = {
  History: "Ancient, medieval and modern India · Indian national movement",
  Geography: "Indian, world and physical geography",
  "Indian Polity": "Constitution of India · Civics and governance",
  Economy: "Indian economy",
  "General Science": "Physics · Chemistry · Biology",
}

const percent = (done: number, total: number) => total ? Math.round(done / total * 100) : 0

function ResourceLinks({ links, label }: { links: ReturnType<typeof inheritedResources>; label?: string }) {
  const anchor = (row: (typeof links)[number], text: string) => {
    const url = String(row.data.url)
    const timestamp = Number(row.data.timestamp)
    const href = timestamp > 0 && row.data.resourceType === "YouTube video" ? url + (url.includes("?") ? "&" : "?") + "t=" + timestamp : url
    return <a key={row.id} className="text-link" href={href} target="_blank" rel="noopener noreferrer">{text}</a>
  }
  if (links.length === 1) return anchor(links[0], label || links[0].name)
  if (!links.length) return label ? <small>Resource not configured</small> : null
  return <details><summary>{label || "Learning links"}</summary><div className="prep-links">{links.map(row => anchor(row, row.name))}</div></details>
}

function TargetRows({ ws, rows, editable = true }: { ws: Workspace; rows: PreparationRecord[]; editable?: boolean }) {
  const done = rows.filter(row => row.data.percent === 100).length
  const groups = new Map<string, PreparationRecord[]>()
  for (const row of rows) {
    const group = groups.get(row.chapter)
    if (group) group.push(row)
    else groups.set(row.chapter, [row])
  }
  return <section className="surface prep-panel target-list"><div className="prep-heading"><div><h2>Study targets</h2><p>{done} completed · {rows.length - done} pending</p></div><strong>{percent(done, rows.length)}%</strong></div>
    <progress value={percent(done, rows.length)} max={100} aria-label="Academic target completion" />
    {!rows.length && <p className="target-empty">No study targets scheduled for this date.</p>}
    {[...groups.values()].map(group => {
      const first = group[0]
      const chapter = ws.chapters.find(item => item.id === first.chapter)
      const subject = ws.library.subjects.find(item => item.id === (chapter?.subject ?? first.data.subject))
      return <div className="target-group" key={first.chapter || "general"}><small>{subject?.name ?? "General"}</small>{chapter && <h3><Link className="text-link" href={"/dashboard/syllabus/" + chapter.id}>{chapter.name}</Link></h3>}{group.map(row => {
      const [type, label] = activityResource(String(row.data.activity ?? ""), row.name)
      const links = type && chapter ? inheritedResources(ws.resources, chapter.id, chapter.subject, type) : []
      const complete = row.data.percent === 100
      return <article className="target-row" data-complete={complete} key={row.id}>
        <div>
          <h3>{row.name}</h3>{type && <ResourceLinks links={links} label={label} />}
        </div>
        <div className="target-row-actions">
          <TargetCompletion id={row.id} done={complete} />
          {editable && <details><summary>Edit target</summary>
            {!complete && <SaveForm action={targetAction} label="Save target">
              <input type="hidden" name="operation" value="edit" /><input type="hidden" name="id" value={row.id} />
              <label>Target date<input type="date" name="day" defaultValue={row.day} required /></label>
              {row.data.targetActivity === true && chapter && <label>Activity<select name="activity" defaultValue={String(row.data.activity)}>{chapter.activities.filter(item => item.enabled).map(item => <option key={item.key} value={item.key}>{item.name}</option>)}</select></label>}
            </SaveForm>}
            <SaveForm action={targetAction} label="Remove" className="target-inline"><input type="hidden" name="operation" value="remove" /><input type="hidden" name="id" value={row.id} /></SaveForm>
          </details>}
        </div>
      </article>
    })}</div>
    })}
  </section>
}

async function goals(ws: Workspace, day: string) {
  return ws.db.find({ owner: ws.owner, kind: "objective", day, archived: false, "data.state": { $ne: "cancelled" } }).sort({ order: 1, createdAt: 1 }).lean()
}

function activeGoals(ws: Workspace, rows: PreparationRecord[]) {
  const eligible = new Set(ws.activeChapters.map(row => row.id))
  return rows.filter(row => !row.chapter || eligible.has(row.chapter))
}

export async function DailyTargets({ day, chapter, all }: { day?: string; chapter?: string; all?: boolean }) {
  const ws = await targetWorkspace()
  const date = dateKey.safeParse(day).data ?? ws.today
  const rows = await goals(ws, date)
  const personal = await listPersonalTargets(ws.owner, date)
  const academicRows = all ? rows : activeGoals(ws, rows)
  const academicDone = academicRows.filter(row => row.data.percent === 100).length
  const personalDone = personal.filter(row => row.completed).length
  const subjects = ws.subjects.map(({ id, name }) => ({ id, name }))
  return <div className="prep-stack phase22">
    <header className="page-heading prep-heading"><div><p className="eyebrow">{date} · {ws.active?.name ?? "Preparation"}</p><h1>Daily Planner</h1></div><a className="primary-button compact-control" href="#target-builder">Add target</a></header>
    <div className="prep-links"><Link className="text-link" aria-current={!all ? "page" : undefined} href={"/dashboard/planner?day=" + date}>Active exam</Link><Link className="text-link" aria-current={all ? "page" : undefined} href={"/dashboard/planner?day=" + date + "&all=1"}>All targets</Link></div>
    <DailyProductivity academicDone={academicDone} academicTotal={academicRows.length} personalDone={personalDone} personalTotal={personal.length} />
    <div className="planner-layout">
      <div className="prep-stack"><TargetRows ws={ws} rows={academicRows} />
        <PersonalTargets initial={personal.map(row => ({ ...row, _id: String(row._id), completedAt: row.completedAt?.toISOString() ?? null }))} day={date} />
      </div>
      <section id="target-builder" className="surface prep-panel"><h2>Add study targets</h2><AddTargets key={ws.active?.id} subjects={subjects} chapters={ws.activeChapters} today={ws.today} initial={chapter} /></section>
    </div>
    {ws.preparationStart && date < ws.preparationStart && <p className="eyebrow">Earlier activity ? before {ws.preparationStart}</p>}
    <form className="prep-search"><label>View target date<input type="date" name="day" defaultValue={date} required /></label><button className="secondary-button compact-control">View day</button></form>
    <Link className="text-link" href="/dashboard/planner?advanced=1">Study timer and detailed planner</Link>
  </div>
}

export function ExaminationCards({ ws, edit = false }: { ws: Workspace; edit?: boolean }) {
  const exams = [...ws.exams].sort((a, b) => Number(b.id === ws.active?.id) - Number(a.id === ws.active?.id))
  const chosenSessions = (ws.profile?.data.sessions ?? {}) as Record<string, string>
  return <div className="target-exams phase22-exams">{exams.map(exam => {
    const selected = ws.active?.id === exam.id
    const variant = ws.variantFor(exam.id)
    const sessions = ws.sessions.filter(row => row.data.exam === exam.id)
    const current = sessions.find(row => row.id === chosenSessions[exam.id])
      ?? sessions.find(row => typeof row.data.date === "string" && row.data.date >= ws.today)
      ?? sessions.find(row => !row.data.date) ?? sessions.at(-1)
    const isAfcat = examCode(exam.name) === "AFCAT"
    const progress = mean(ws.forExam(exam, variant).map(row => row.percent))
    const examDate = String(current?.data.date ?? "")
    const dateLabel = examDate ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(examDate)) : ""
    return <article className="surface target-exam" data-active={selected} key={exam.id}>
      <div className="target-exam-photo"><DefenceImage photo={isAfcat ? "afcat22" : "cds22"} sizes="(max-width: 760px) 100vw, 440px" priority={selected} /></div>
      <div className="target-exam-copy">
        <small>{selected ? "Active examination" : "Available"}{current && " · " + current.name}</small>
        <h3>{exam.name}</h3>
        {(selected || edit) && <>
          <p>{dateLabel && <>{dateLabel} · </>}<strong>{countdown(ws.today, examDate)}</strong></p>
          {typeof current?.data.reference === "string" && current.data.reference && <a className="text-link" href={current.data.reference} target="_blank" rel="noopener noreferrer">Official schedule</a>}
          <p>{progress}% preparation</p><progress value={progress} max={100} aria-label={exam.name + " preparation"} />
        </>}
        {edit && <SaveForm action={targetAction} label={selected ? "Save preferences" : "Select " + exam.name}>
          <input type="hidden" name="operation" value="active-exam" /><input type="hidden" name="exam" value={exam.id} />
          <div className="target-choices">
            {!!sessions.length && <label>Session<select name="session" defaultValue={current?.id}>{sessions.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
            {!isAfcat && <label>CDS option<select name="variant" defaultValue={variant?.id ?? ""}><option value="">IMA, INA and AFA</option>{ws.library.variants.filter(row => row.data.exam === exam.id).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
          </div>
        </SaveForm>}
      </div>
    </article>
  })}</div>
}

export async function MyExaminations() {
  const ws = await targetWorkspace()
  return <div className="prep-stack"><header className="page-heading"><h1>My examinations</h1></header><ExaminationCards ws={ws} edit /></div>
}

export async function SimpleSyllabus({ subject }: { subject?: string }) {
  const ws = await targetWorkspace()
  return <div className="prep-stack"><header className="page-heading"><h1>My Syllabus</h1></header>
    {ws.subjects.map(row => {
      const chapters = ws.activeChapters.filter(chapter => chapter.subject === row.id)
      const complete = chapters.filter(chapter => chapter.percent === 100).length
      return <details key={row.id} open={subject === row.id || undefined} className="surface prep-panel target-syllabus"><summary><strong>{row.name}</strong><small>{complete} / {chapters.length} chapters complete · {mean(chapters.map(chapter => chapter.percent))}%</small></summary>
        <div className="target-chapters">{chapters.map(chapter => <Link href={"/dashboard/syllabus/" + chapter.id} key={chapter.id}>{chapter.name}<small>{chapter.percent === 100 ? "Complete" : chapter.percent ? chapter.percent + "%" : "Not started"}{ws.active && chapter.expected[examCode(ws.active.name)] != null && " · " + chapter.expected[examCode(ws.active.name)] + " expected questions"}</small></Link>)}</div>
      </details>
    })}
  </div>
}

export async function SimpleChapter({ chapterId }: { chapterId: string }) {
  const ws = await targetWorkspace()
  const chapter = ws.chapters.find(row => row.id === chapterId)
  const record = ws.library.chapters.find(row => row.id === chapterId)
  if (!record && await ws.db.exists({ owner: "catalogue", kind: "chapter", id: chapterId, archived: true })) return <ChapterWorkspace chapterId={chapterId} query={{}} />
  if (!chapter || !record) notFound()
  const subject = ws.library.subjects.find(row => row.id === chapter.subject)
  const links = inheritedResources(ws.resources, chapter.id, chapter.subject)
  return <div className="prep-stack">
    <header className="surface prep-chapter-banner"><div><Link className="text-link" href={"/dashboard/syllabus?subject=" + chapter.subject}>{subject?.name}</Link><h1>{chapter.name}</h1>{subject?.name === "General Knowledge" && gkScope[chapter.name] && <p>{gkScope[chapter.name]}</p>}<p>{chapter.percent}% prepared</p><progress value={chapter.percent} max={100} aria-label="Chapter progress" /></div><div className="target-chapter-art">{subject && ["Mathematics", "Reasoning", "General Knowledge", "English"].includes(subject.name) && !record.data.illustration && !subject.data.illustration ? <ChapterArtwork subject={subject.name as Subject} illustration={chapter.name === "Percentage" ? "percentage" : undefined} /> : <Artwork row={record} library={ws.library} />}</div></header>
    <section className="surface prep-panel"><h2>Preparation checklist</h2><SaveForm action={preparationAction} label="Save checklist">
      <input type="hidden" name="operation" value="progress" /><input type="hidden" name="chapter" value={chapter.id} />
      <div className="target-checklist">{chapter.activities.filter(item => item.enabled).map(item => <label key={item.key}>
        {item.type === "binary" ? <><input type="hidden" name={item.key} value="0" disabled={!!chapter.values[item.key] && !chapter.manual[item.key]} /><input name={item.key} type="checkbox" value="1" defaultChecked={!!chapter.values[item.key]} disabled={!!chapter.values[item.key] && !chapter.manual[item.key]} /></> : <input name={item.key} type="number" min="0" max={item.type === "percentage" ? 100 : 100000} defaultValue={chapter.manual[item.key] ?? ""} />}
        {item.name}
      </label>)}</div>
    </SaveForm><Link className="text-link" href={"/dashboard/planner?chapter=" + chapter.id}>Add to today’s targets</Link></section>
    <section className="surface prep-panel"><h2>Learning resources</h2>{!links.length && <p>Resource not configured</p>}
      <div className="prep-links">{links.map(row => <ResourceLinks key={row.id} links={[row]} />)}</div>
    </section>
    <Link className="text-link" href={"/dashboard/syllabus/" + chapter.id + "?advanced=1"}>Chapter details and personal notes</Link>
  </div>
}

export async function TargetOverview({ mode = "overview" }: { mode?: "overview" | "progress" | "history" }) {
  const ws = await targetWorkspace()
  const eligible = ws.activeChapters.map(row => row.id)
  const [today, history, streakHistory] = await Promise.all([
    ws.preparationStart && ws.today < ws.preparationStart ? [] : goals(ws, ws.today),
    ws.db.aggregate<{ _id: string; total: number; done: number }>([
      { $match: { owner: ws.owner, kind: "objective", archived: false, day: { $gte: preparationFrom(shiftDate(ws.today, -55), ws.preparationStart), $lte: ws.today }, "data.state": { $ne: "cancelled" }, ...(mode === "history" ? {} : { chapter: { $in: [...eligible, ""] } }) } },
      { $group: { _id: "$day", total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ["$data.percent", 100] }, 1, 0] } } } },
    ]),
    ws.db.find({ owner: ws.owner, kind: "objective", "data.state": { $ne: "cancelled" }, $or: [{ day: { $lte: ws.today } }, { "data.missedDays.0": { $exists: true } }] })
      .select({ day: 1, archived: 1, "data.percent": 1, "data.completedDay": 1, "data.removedDay": 1, "data.missedDays": 1 }).lean(),
  ])
  const dates = new Map(history.map(row => [row._id, row]))
  const days = Array.from({ length: 56 }, (_, index) => {
    const day = shiftDate(ws.today, index - 55)
    const row = dates.get(day)
    return { day, done: row?.done ?? 0, total: row?.total ?? 0 }
  })
  const streakDays = new Map<string, { day: string; done: number; total: number }>()
  const logTarget = (day: string, complete: boolean) => {
    if (day > ws.today || (ws.preparationStart && day < ws.preparationStart)) return
    const row = streakDays.get(day) ?? { day, done: 0, total: 0 }
    row.total++
    if (complete) row.done++
    streakDays.set(day, row)
  }
  for (const row of streakHistory) {
    const missed = new Set((row.data.missedDays ?? []) as string[])
    missed.delete(row.day)
    for (const day of missed) logTarget(day, false)
    if (!row.archived || typeof row.data.removedDay === "string" && row.data.removedDay > row.day) {
      logTarget(row.day, row.data.percent === 100 && (typeof row.data.completedDay !== "string" || row.data.completedDay <= row.day))
    }
  }
  const streak = targetStreak([...streakDays.values()], ws.today)
  const code = ws.active ? examCode(ws.active.name) : "AFCAT"
  const chapters = ws.activeChapters.map(row => ({ ...row, expected: row.expected[code] ?? null, limit: row.limits[code] }))
  const marks = coverage(chapters, code)
  const completed = chapters.filter(row => row.percent === 100).length
  const activeToday = activeGoals(ws, today)
  const academicDone = activeToday.filter(row => row.data.percent === 100).length
  const done = academicDone
  const personalToday = await listPersonalTargets(ws.owner, ws.today)
  const personalDone = personalToday.filter(row => row.completed).length
  const productivity = dailyProgress(academicDone, activeToday.length, personalDone, personalToday.length)
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: ws.timezone }).format(new Date())
  const coverageLabel = code === "AFCAT" ? "Estimated Marks Covered" : "Expected questions covered"
  const value = marks.covered === null || !marks.configured ? "—" : Number(marks.covered.toFixed(2))
  if (mode === "overview") {
    const present = (exam: NonNullable<Workspace["active"]>) => {
      const sessions = ws.sessions.filter(row => row.data.exam === exam.id)
      const chosen = (ws.profile?.data.sessions as Record<string, string> | undefined)?.[exam.id]
      const next = sessions.find(row => row.id === chosen) ?? sessions.find(row => typeof row.data.date === "string" && row.data.date >= ws.today) ?? sessions.at(-1)
      const afcat = examCode(exam.name) === "AFCAT"
      return { name: exam.name, session: next?.name, countdown: countdown(ws.today, String(next?.data.date ?? "")),
        progress: mean(ws.forExam(exam, ws.variantFor(exam.id)).map(row => row.percent)), photo: afcat ? "rafale" as const : "cds22" as const }
    }
    const secondary = ws.exams.find(exam => exam.id !== ws.active?.id)
    return <PreparationOverview data={{
      date, primary: ws.active && present(ws.active), secondary: secondary && present(secondary),
      coverage: typeof value === "number" ? value : null, coverageLabel,
      estimateSummary: marks.valid ? marks.configured + " of " + chapters.length + " chapters estimated" : "Allocation needs review",
      streak: streak.current, done: productivity.done, total: productivity.total,
      academicDone, academicTotal: activeToday.length,
      personalDone, personalTotal: personalToday.length,
      history: days.slice(-7),
      subjects: ws.subjects.map(row => {
        const items = chapters.filter(chapter => chapter.subject === row.id)
        return { id: row.id, name: row.name, percent: mean(items.map(chapter => chapter.percent)), done: items.filter(chapter => chapter.percent === 100).length, total: items.length }
      }),
    }}>
      <DailyProductivity academicDone={academicDone} academicTotal={activeToday.length} personalDone={personalDone} personalTotal={personalToday.length} />
      {activeToday.length ? <TargetRows ws={ws} rows={activeToday} editable={false} /> : undefined}
      <PersonalTargets initial={personalToday.map(row => ({ ...row, _id: String(row._id), completedAt: row.completedAt?.toISOString() ?? null }))} day={ws.today} compact />
    </PreparationOverview>
  }
  return <div className="prep-stack phase22">
    <header className="page-heading prep-heading"><div><p className="eyebrow">{date}{ws.active && mode !== "history" && " · " + ws.active.name}</p><h1>{mode === "progress" ? "Progress" : "Study History"}</h1></div>
    </header>
    {mode !== "history" && <dl className="surface phase-metrics">
      <div><dt>{coverageLabel}</dt><dd>{typeof value === "number" ? <Ticker value={value} decimals={2} /> : value}</dd><small>{marks.valid ? marks.configured + " of " + chapters.length + " chapters estimated" : marks.conflicts.length ? "Shared topic allocation needs review" : "AFCAT allocation exceeds 100 questions"}</small></div>
      <div><dt>Today’s targets</dt><dd><Ticker value={done} /> / {activeToday.length}</dd><small>Completed for {ws.active?.name ?? "your plan"}</small></div>
      <div><dt>Target streak</dt><dd><Ticker value={streak.current} /></dd><small>Consecutive days · all targets</small></div>
      <div><dt>Chapters completed</dt><dd><Ticker value={completed} /> / {chapters.length}</dd><small>{mean(chapters.map(row => row.percent))}% overall preparation</small></div>
    </dl>}
    {mode !== "history" && <div className="workspace-summary-layout">
    {mode === "progress" && <section className="surface prep-panel"><h2>{coverageLabel}</h2>
      <div className="prep-links"><Link className="text-link" href="/dashboard/analytics?view=activity">Activity breakdown and trends</Link><Link className="text-link" href="/dashboard/mocks">Mock performance</Link></div>
      <p>{code === "AFCAT" ? "Estimated examination marks represented by completed preparation chapters. This is not a predicted examination score." : "Expected questions represented by completed chapters across applicable CDS papers."}</p>
      {marks.valid && marks.total > 0 && <div className="coverage-visual"><progress value={marks.covered ?? 0} max={marks.total} aria-label="Covered share of configured estimates" /><div><span>Covered</span><span>Remaining configured</span><span>{marks.unknown} unconfigured chapters</span></div></div>}
      <p>{marks.valid && marks.configured > 0 ? value + " covered · " + Number((marks.total - (marks.covered ?? 0)).toFixed(2)) + " remaining in configured estimates." : "Coverage is unavailable."} {marks.unknown} chapters have no estimate.</p>
    </section>}
    <section className="surface prep-panel phase-subjects"><h2>Subject preparation</h2><div className="subject-progress">{ws.subjects.map(row => {
      const group = chapters.filter(chapter => chapter.subject === row.id)
      const value = mean(group.map(chapter => chapter.percent))
      const subjectCoverage = coverage(group, code)
      return <div key={row.id}><div><Link href={"/dashboard/syllabus?subject=" + row.id}>{row.name}</Link><strong>{value}%</strong></div><progress max={100} value={value} aria-label={row.name} /><small>{group.filter(chapter => chapter.percent === 100).length} / {group.length} chapters complete{mode === "progress" && marks.valid && subjectCoverage.configured > 0 && " · " + Number((subjectCoverage.covered ?? 0).toFixed(2)) + (code === "AFCAT" ? " marks covered" : " questions covered")}</small></div>
    })}</div></section>
    </div>}
    <div className="analytics-layout"><TargetChart days={days.slice(-30)} /><Consistency days={days.map(row => streakDays.get(row.day) ?? { ...row, total: 0, done: 0 })} {...streak} /></div>
    {mode === "progress" && <ChapterBreakdown afcat={code === "AFCAT"} valid={marks.valid} chapters={chapters.map(row => ({ ...row, subject: ws.subjects.find(subject => subject.id === row.subject)?.name ?? "" }))} />}
    {mode === "history" && <Link className="text-link" href="/dashboard/journal?advanced=1">Private study journal</Link>}
  </div>
}














