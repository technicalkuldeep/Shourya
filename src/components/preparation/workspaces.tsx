import Link from "next/link"
import { notFound } from "next/navigation"
import { CalendarDays, BookOpen, LibraryBig, Timer } from "lucide-react"
import type { PreparationRecord } from "@/models/preparation"
import { id, dateKey, groupDate, mean, normalizeResource, shiftDate, type Activity } from "@/lib/preparation/rules"
import { effectiveProgress } from "@/lib/preparation/phase21"
import { analytics, catalogue, workspace } from "@/services/preparation/read"
import { listRecords, sharedOwner } from "@/services/preparation/store"
import { templateFor } from "@/services/preparation/student"
import { preparationAction } from "@/app/dashboard/preparation-actions"
import { SaveForm } from "./forms"
import { Choose, PersonalEditor, ProfileForm, RowAction } from "./student-forms"
import { TimerClock } from "./timer"
import { ChapterNotes } from "./notes"
import { StudyChart } from "@/components/charts/study-chart"

type Query = Record<string, string | undefined>
type Catalogue = Awaited<ReturnType<typeof catalogue>>

export function mappedChapters(library: Catalogue, choice: string) {
  const variant = library.variants.find(item => item.id === choice)
  const exam = library.exams.find(item => item.id === (variant?.data.exam ?? choice))
  const subjects = (variant?.data.subjects ?? exam?.data.subjects ?? []) as string[]
  const activeSubjects = new Set(library.subjects.map(subject => subject.id))
  const chapters = new Set(library.chapters.filter(chapter => {
    const subject = String(chapter.data.subject)
    return activeSubjects.has(subject) && (!subjects.length || subjects.includes(subject))
  }).map(chapter => chapter.id))
  return new Set(library.mappings.filter(row => row.data.exam === exam?.id && (!row.data.variant || row.data.variant === variant?.id))
    .filter(row => chapters.has(row.chapter))
    .map(row => row.chapter))
}

export function Artwork({ row, library }: { row: PreparationRecord; library: Catalogue }) {
  const subject = library.subjects.find(item => item.id === row.data.subject)
  const art = library.illustrations.find(item => item.id === row.data.illustration)
    ?? library.illustrations.find(item => item.id === subject?.data.illustration)
  const builtin = art?.data.builtin
  const source = typeof art?.data.image === "string" ? art.data.image : typeof builtin === "string" ? "/images/chapters/editorial/" + builtin + ".webp" : ""
  return <div className="prep-art">
    {source ? <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={source} alt={String(art?.data.alt ?? "")} loading="lazy" referrerPolicy="no-referrer" style={{ objectPosition: String(art?.data.position ?? "center") }} />
    </> : <BookOpen size={26} aria-hidden />}
  </div>
}

export async function ExamsWorkspace() {
  const [{ profile, account, owner }, library] = await Promise.all([workspace(), catalogue()])
  const statuses = await listRecords(owner, { kind: "progress" }, 1000)
  const choices = (profile?.data.selections ?? []) as string[]
  return <div className="prep-stack">
    <header className="page-heading"><h1>My exams</h1><p>Choose the examinations and variants you are preparing for.</p></header>
    {!library.exams.length && <section className="surface prep-panel"><h2>The catalogue is empty</h2><p>Examinations will appear as your administrator creates them. You can still plan a study day or start a timer.</p></section>}
    <section className="surface prep-panel"><h2>Study preferences</h2><ProfileForm exams={library.exams} variants={library.variants} subjects={library.subjects} timezone={account.preferences.timezone} details={profile ?? undefined} /></section>
    {choices.map(key => {
      const exam = library.exams.find(item => item.id === key)
      const variant = library.variants.find(item => item.id === key)
      const record = exam ?? variant
      if (!record) return null
      const ids = mappedChapters(library, key)
      const chapters = library.chapters.filter(item => ids.has(item.id))
      return <section key={key} className="surface prep-panel"><h2>{variant ? library.exams.find(item => item.id === variant.data.exam)?.name + " · " : ""}{record.name}</h2>
        {typeof record.data.description === "string" && <p>{record.data.description}</p>}
        <p>{record.data.date ? "Exam date " + String(record.data.date) : "Date pending"}</p>
        <p>{chapters.length ? mean(chapters.map(chapter => Number(statuses.find(item => item.chapter === chapter.id)?.data.percent ?? 0))) + "% of " + chapters.length + " configured chapters" : "No mapped chapters"}</p>
        <Link className="text-link" href={"/dashboard/syllabus?exam=" + key}>Open syllabus</Link>
      </section>
    })}
  </div>
}

export async function SyllabusWorkspace({ query }: { query: Query }) {
  const [{ owner, profile }, library] = await Promise.all([workspace(), catalogue()])
  const statuses = await listRecords(owner, { kind: "progress" }, 1000)
  const indexed = new Map(statuses.map(row => [row.chapter, Number(row.data.percent ?? 0)]))
  const search = (query.q ?? "").trim().toLowerCase()
  const filtered = query.exam ? mappedChapters(library, query.exam) : null
  const preferences = (profile?.data.priorities ?? []) as string[]
  const view = query.view === "grid" ? "grid" : "list"
  const results = library.chapters.filter(row => {
    const percent = indexed.get(row.id) ?? 0
    return library.subjects.some(subject => subject.id === row.data.subject)
      && (!search || [row.name, row.data.aliases].some(value => String(value ?? "").toLowerCase().includes(search)))
      && (!filtered || filtered.has(row.id)) && (!query.subject || query.subject === row.data.subject)
      && (!query.category || query.category === row.data.category)
      && (query.status === "complete" ? percent === 100 : query.status === "progress" ? percent > 0 && percent < 100 : query.status === "new" ? percent === 0 : true)
  })
  if (query.sort === "name") results.sort((a, b) => a.name.localeCompare(b.name))
  if (query.sort === "recent") {
    const touched = new Map(statuses.map(row => [row.chapter, row.updatedAt.getTime()]))
    results.sort((a, b) => (touched.get(b.id) ?? 0) - (touched.get(a.id) ?? 0))
  }
  const page = Math.max(1, Math.min(1000, Number.parseInt(query.page ?? "1", 10) || 1))
  const href = (index: number) => "/dashboard/syllabus?" + new URLSearchParams({ ...Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => typeof entry[1] === "string")), page: String(index) })
  return <div className="prep-stack">
    <header className="page-heading"><h1>Syllabus</h1><p>Study the configured chapter library and track your own preparation.</p></header>
    <div className="prep-metric-strip">{[...library.subjects].sort((a, b) => Number(preferences.includes(b.id)) - Number(preferences.includes(a.id))).map(subject => {
      const values = library.chapters.filter(row => row.data.subject === subject.id).map(row => indexed.get(row.id) ?? 0)
      return <Link key={subject.id} className="surface prep-mini" href={"/dashboard/syllabus?subject=" + subject.id}><span>{subject.name}</span><strong>{mean(values)}%</strong><small>{values.filter(value => value === 100).length} of {values.length} complete</small></Link>
    })}</div>
    <section className="surface prep-panel">
      <form className="prep-search">
        <label>Search chapters<input name="q" defaultValue={query.q} maxLength={150} /></label>
        <Choose name="subject" label="Subject" rows={library.subjects} value={query.subject} />
        <Choose name="category" label="Category" rows={library.categories} value={query.category} />
        <Choose name="exam" label="Examination" rows={[...library.exams, ...library.variants]} value={query.exam} />
        <label>Status<select name="status" defaultValue={query.status}><option value="">All</option><option value="new">Not started</option><option value="progress">In progress</option><option value="complete">Checklist complete</option></select></label>
        <label>Sort<select name="sort" defaultValue={query.sort}><option value="">Catalogue order</option><option value="name">Name</option><option value="recent">Recently studied</option></select></label>
        <label>View<select name="view" defaultValue={view}><option value="list">Compact</option><option value="grid">Grid</option></select></label>
        <button className="secondary-button">Apply filters</button>
      </form>
    </section>
    {!results.length && <div className="surface prep-panel"><h2>No matching chapters</h2><p>{library.chapters.length ? "Try another search or clear the filters." : "Your administrator can add chapters using the names in your learning playlists."}</p></div>}
    <div className={view === "grid" ? "prep-chapter-grid" : "prep-stack"}>
      {results.slice((page - 1) * 24, page * 24).map(row => {
        const percent = indexed.get(row.id) ?? 0
        return <Link href={"/dashboard/syllabus/" + row.id} className={"surface prep-chapter " + view} key={row.id}>
          <Artwork row={row} library={library} /><div><small>{library.subjects.find(item => item.id === row.data.subject)?.name}</small>
            <h3>{row.name}</h3><progress max={100} value={percent} aria-label="Checklist progress" /><span>{percent}%</span></div>
        </Link>
      })}
    </div>
    <nav className="prep-links" aria-label="Syllabus pages">{page > 1 && <Link href={href(page - 1)}>Previous</Link>}{results.length > page * 24 && <Link href={href(page + 1)}>Next</Link>}</nav>
  </div>
}

function ResourceRow({ row, completedAt, day, library, editable, subtopics }: {
  row: PreparationRecord; completedAt?: string; day: string; library: Catalogue; editable: boolean; subtopics: PreparationRecord[]
}) {
  const done = Boolean(completedAt)
  const link = typeof row.data.url === "string" ? row.data.url : undefined
  let youtube: ReturnType<typeof normalizeResource> | undefined
  try { if (link) youtube = normalizeResource(link) } catch {}
  const timestamp = Math.max(0, Number(row.data.timestamp ?? 0))
  const playback = youtube && "video" in youtube && youtube.video ? "https://www.youtube-nocookie.com/embed/" + youtube.video + "?start=" + timestamp : null
  return <article className="prep-record">
    <div><h3>{row.name}</h3><p>{String(row.data.resourceType ?? "Resource")} · {editable ? "Personal" : "Shared"} · {done ? "Completed " + completedAt : "To study"}</p>
      <p>{[library.providers.find(provider => provider.id === row.data.provider)?.name, Number(row.data.minutes ?? row.data.duration) > 0 ? Number(row.data.minutes ?? row.data.duration) + " min" : "", "Added " + (row.day || row.createdAt.toISOString().slice(0, 10))].filter(Boolean).join(" · ")}</p>
      {Boolean(row.data.notes) && <p className="prep-notes">{String(row.data.notes)}</p>}</div>
    {link && <a className="text-link" href={link} target="_blank" rel="noreferrer">Open resource</a>}
    {playback && <details className="prep-disclosure"><summary>YouTube player</summary><iframe className="prep-video" title={row.name} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" src={playback} allowFullScreen /></details>}
    <RowAction operation="complete-resource" label={done ? "Mark incomplete" : "Mark completed"} fields={{ resource: row.id, done: done ? "no" : "yes" }} />
    {editable && <details className="prep-disclosure"><summary>Edit resource</summary>
      <PersonalEditor kind="resource" row={row} day={day} chapter={row.chapter || undefined} chapters={library.chapters} providers={library.providers} subtopics={subtopics.filter(item => item.chapter === row.chapter)} />
      <RowAction operation="archive" label="Archive resource" fields={{ kind: "resource", id: row.id }} />
    </details>}
  </article>
}

export async function ResourceWorkspace({ chapter, query }: { chapter?: string; query?: Query }) {
  const [{ db, owner, today }, library] = await Promise.all([workspace(), catalogue()])
  const page = Math.max(1, Math.min(1000, Number.parseInt(query?.page ?? "1", 10) || 1))
  const chapterFilter = chapter ?? (id.safeParse(query?.chapter).success ? query?.chapter : undefined)
  const search = (query?.q ?? "").trim().slice(0, 150)
  const [resources, subtopics] = await Promise.all([
    db.find({
      $or: [{ owner, kind: "resource" }, { owner: sharedOwner, kind: "shared" }], archived: false,
      ...(chapterFilter ? { chapter: chapterFilter } : {}),
      ...(search ? { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {}),
    }).sort({ order: 1, id: 1 }).skip((page - 1) * 24).limit(25).lean(),
    listRecords(sharedOwner, { kind: "subtopic", ...(chapter ? { chapter } : {}), archived: false }, 1000),
  ])
  const completions = await db.find({ owner, kind: "completion", key: { $in: resources.map(resource => resource.id) } }).lean()
  const done = new Map(completions.filter(item => item.data.done).map(item => [item.key, item.day]))
  const href = (index: number) => (chapter ? "/dashboard/syllabus/" + chapter : "/dashboard/resources") + "?" + new URLSearchParams({
    ...(chapter ? { view: "resources" } : {}), ...(chapterFilter && !chapter ? { chapter: chapterFilter } : {}), ...(search ? { q: search } : {}), page: String(index),
  })
  return <section className="surface prep-panel"><h2>{chapter ? "Learning resources" : "Resource library"}</h2>
    {!chapter && <form className="prep-search">
      <label>Search resources<input name="q" maxLength={150} defaultValue={search} /></label>
      <Choose name="chapter" label="Chapter" rows={library.chapters} value={chapterFilter} />
      <button className="secondary-button">Filter resources</button>
    </form>}
    <details className="prep-disclosure"><summary>Add a personal resource</summary>
      <PersonalEditor kind="resource" day={today} chapter={chapter} chapters={library.chapters} providers={library.providers} subtopics={chapter ? subtopics : []} />
    </details>
    {!resources.length && <p>Add a lecture, playlist or study reference to get started.</p>}
    {resources.slice(0, 24).map(row => <ResourceRow key={row.id} row={row} completedAt={done.get(row.id)} day={today} library={library} editable={row.owner === owner} subtopics={subtopics} />)}
    <nav className="prep-links" aria-label="Resource pages">{page > 1 && <Link href={href(page - 1)}>Previous</Link>}{resources.length > 24 && <Link href={href(page + 1)}>Next</Link>}</nav>
  </section>
}

export async function ChapterWorkspace({ chapterId, view = "overview", query }: { chapterId: string; view?: string; query?: Query }) {
  const [{ db, owner, today, timezone }, library] = await Promise.all([workspace(), catalogue()])
  if (!id.safeParse(chapterId).success) notFound()
  const row = await db.findOne({ owner: sharedOwner, id: chapterId, kind: "chapter" }).lean()
  if (!row) notFound()
  const [saved, note, activityRows, subtopics, completedTargets] = await Promise.all([
    db.findOne({ owner, kind: "progress", chapter: chapterId }).lean(),
    db.findOne({ owner, kind: "note", chapter: chapterId }).lean(),
    db.find({ owner, chapter: chapterId, archived: false, kind: { $in: ["practice", "session", "objective", "event"] } }).sort({ updatedAt: -1 }).limit(80).lean(),
    listRecords(sharedOwner, { kind: "subtopic", chapter: chapterId, archived: false }),
    db.distinct("data.activity", { owner, kind: "objective", chapter: chapterId, archived: false, "data.targetActivity": true, "data.percent": 100 }),
  ])
  const template = saved ? { activities: saved.data.activities as Activity[] } : await templateFor(row)
  const values = (saved?.data.values ?? {}) as Record<string, number>
  const { percent } = effectiveProgress(template.activities, values, new Set(completedTargets.map(String)))
  const base = "/dashboard/syllabus/" + chapterId
  const related = library.mappings.filter(item => item.chapter === chapterId).map(item => {
    const exam = library.exams.find(exam => exam.id === item.data.exam)
    const variant = library.variants.find(variant => variant.id === item.data.variant)
    return exam && (!item.data.variant || variant) ? exam.name + (variant ? " · " + variant.name : "") : ""
  }).filter(Boolean)
  const last = activityRows.find(item => item.kind === "session" && item.data.state === "finished")
  const relatedObjectives = activityRows.filter(item => item.kind === "objective").slice(0, 6)
  return <div className="prep-stack">
    <Link href="/dashboard/syllabus" className="text-link">Back to syllabus</Link>
    <header className="surface prep-chapter-banner"><div><p>{library.subjects.find(subject => subject.id === row.data.subject)?.name}{row.data.category ? " · " + (library.categories.find(category => category.id === row.data.category)?.name ?? "Archived category") : ""}</p>
      <h1>{row.name}</h1><p>{row.archived ? "Archived chapter · history remains available" : related.length ? [...new Set(related)].join(", ") : "Examination relevance unknown"}</p><progress max={100} value={percent} aria-label="Chapter checklist progress" /><p>{percent}% · {percent === 100 ? "Checklist complete" : percent > 0 ? "In progress" : "Not started"} · Mastery unassessed</p></div>
      <Artwork row={row} library={library} />
    </header>
    <nav className="prep-tabs" aria-label="Chapter sections">{["overview", "preparation", "resources", "practice", "notes", "activity"].map(tab =>
      <Link key={tab} href={base + "?view=" + tab} aria-current={tab === view ? "page" : undefined}>{tab}</Link>)}</nav>
    {view === "resources" ? <ResourceWorkspace chapter={chapterId} query={query} /> : <section className="surface prep-panel">
      {view === "notes" ? <><h2>Private notes</h2><ChapterNotes chapter={chapterId} text={String(note?.data.text ?? "")} /></> : view === "preparation" ? <>
        <h2>Preparation checklist</h2><p>Preparation measures the activities below. It does not assess exam readiness.</p>
        <SaveForm action={preparationAction} label="Save progress">
          <input type="hidden" name="operation" value="progress" /><input type="hidden" name="chapter" value={chapterId} />
          {!template.activities.length && <p>No template is configured. Add a personal activity below.</p>}
          {template.activities.filter(activity => activity.enabled).map(activity => <label key={activity.key}>{activity.name}{activity.optional ? " (optional)" : ""}<small>{activity.description || (activity.type === "binary" ? "Completion" : "Target " + activity.target)}</small>
            {activity.type === "binary" ? <select name={activity.key} defaultValue={String(values[activity.key] ?? (activity.optional ? "" : 0))}>
              {activity.optional && <option value="">Exclude</option>}<option value="0">Incomplete</option><option value="1">Complete</option>
            </select> : <input type="number" step={activity.type === "percentage" || activity.type === "target" ? "any" : 1} min={0} max={activity.type === "percentage" ? 100 : 100000} name={activity.key} defaultValue={values[activity.key]} />}</label>)}
        </SaveForm>
        <details className="prep-disclosure"><summary>Add a personal activity</summary><SaveForm action={preparationAction} label="Add activity">
          <input type="hidden" name="operation" value="custom" /><input type="hidden" name="chapter" value={chapterId} />
          <label>Name<input name="name" required maxLength={150} /></label>
          <label>Weight<input name="weight" type="number" defaultValue={1} min={1} max={1000} required /></label>
          <label>Target<input name="target" type="number" defaultValue={1} min={1} max={100000} required /></label>
          <label>Optional activity<select name="optional"><option value="no">Required</option><option value="yes">Optional</option></select></label>
        </SaveForm></details>
        {template.activities.length > 0 && <details className="prep-disclosure"><summary>Customize activity weights and applicability</summary>
          {template.activities.map(activity => <SaveForm key={activity.key} action={preparationAction} label="Update activity">
            <input type="hidden" name="operation" value="configure-activity" /><input type="hidden" name="chapter" value={chapterId} />
            <input type="hidden" name="activity" value={activity.key} />
            <label>{activity.name} weight<input name="weight" type="number" defaultValue={activity.weight} min={0.01} step="any" max={1000} required /></label>
            <label>Applicability<select name="enabled" defaultValue={activity.enabled ? "yes" : "no"}><option value="yes">Included</option><option value="no">Disabled</option></select></label>
          </SaveForm>)}
        </details>}
      </> : view === "practice" ? <>
        <h2>Practice results</h2><details className="prep-disclosure"><summary>Record practice</summary><PersonalEditor kind="practice" day={today} chapter={chapterId} providers={library.providers} /></details>
        {activityRows.filter(item => item.kind === "practice").map(item => <details className="prep-disclosure" key={item.id}>
          <summary>{item.name} · {item.day} · {Number(item.data.attempted) ? Math.round(Number(item.data.correct) / Number(item.data.attempted) * 100) + "% accuracy" : "No attempts"}</summary>
          <PersonalEditor kind="practice" row={item} day={today} chapter={chapterId} providers={library.providers} />
          <RowAction operation="archive" label="Archive result" fields={{ kind: "practice", id: item.id }} />
        </details>)}
      </> : view === "activity" ? <>
        <h2>Chapter activity</h2>{!activityRows.length && <p>No recorded activity.</p>}
        {activityRows.map(item => <div className="prep-record" key={item.id}><h3>{item.name}</h3><p>{String(item.data.type ?? item.kind)} · {item.day}</p></div>)}
      </> : <>
        <h2>Chapter overview</h2><p>{String(row.data.description ?? "") || "No description has been added."}</p>
        <p>{last ? "Last studied " + last.day : "No study sessions yet"}{saved?.data.completedAt ? " · Checklist completed " + groupDate(new Date(String(saved.data.completedAt)), timezone) : ""}</p>
        <h3>Subtopics</h3>{subtopics.length ? <ul>{subtopics.map(item => <li key={item.id}>{item.name}</li>)}</ul> : <p>No subtopics configured.</p>}
        {relatedObjectives.length > 0 && <><h3>Related objectives</h3><ul>{relatedObjectives.map(item =>
          <li key={item.id}><Link className="text-link" href={"/dashboard/planner?day=" + item.day}>{item.name} · {String(item.data.percent)}%</Link></li>,
        )}</ul></>}
        <details className="prep-disclosure"><summary>Start a study session</summary><PersonalEditor kind="start" day={today} chapter={chapterId} /></details>
        <Link className="text-link" href="/dashboard/planner?advanced=1#study-timer">Open timer controls</Link>
        <details className="prep-disclosure"><summary>Plan a study objective</summary><PersonalEditor kind="objective" day={today} chapter={chapterId} activities={template.activities.map(item => ({ id: item.key, name: item.name }))} /></details>
      </>}
    </section>}
  </div>
}

export async function PlannerWorkspace({ query, journal = false }: { query: Query; journal?: boolean }) {
  const [{ db, owner, today }, library] = await Promise.all([workspace(), catalogue()])
  const day = dateKey.safeParse(query.day).success ? query.day! : today
  const week = !journal && query.view === "week"
  const dates = Array.from({ length: 7 }, (_, index) => shiftDate(day, index - (week ? 0 : 3)))
  const last = week ? dates[6] : day
  const [rows, active, history, entry, overdue, upcoming] = await Promise.all([
    db.find({ owner, archived: false, day: { $gte: day, $lte: last }, kind: { $in: ["objective", "session", "practice"] } }).sort({ day: 1, order: 1 }).limit(200).lean(),
    db.findOne({ owner, kind: "session", slot: "timer" }).lean(),
    listRecords(owner, { kind: "event", day }, 200),
    db.findOne({ owner, kind: "journal", key: day }).lean(),
    journal ? Promise.resolve([]) : db.find({ owner, kind: "objective", archived: false, day: { $lt: today }, "data.percent": { $lt: 100 } }).sort({ day: 1 }).limit(12).lean(),
    journal ? Promise.resolve([]) : db.find({ owner, kind: "objective", archived: false, day: { $gt: last > today ? last : today }, "data.percent": { $lt: 100 } }).sort({ day: 1, order: 1 }).limit(8).lean(),
  ])
  const objectives = rows.filter(item => item.kind === "objective")
  const sessions = rows.filter(item => item.kind === "session" && item.data.state === "finished")
  const practice = rows.filter(item => item.kind === "practice")
  const total = (records: PreparationRecord[]) => records.reduce((sum, row) => sum + Number(row.data.minutes ?? 0), 0)
  const [resources, templates, snapshots] = journal ? [[], [], []] : await Promise.all([
    db.find({ $or: [{ owner, kind: "resource" }, { owner: sharedOwner, kind: "shared" }], archived: false }).limit(200).lean(),
    listRecords(sharedOwner, { kind: "template", archived: false }, 200),
    listRecords(owner, { kind: "progress", archived: false }, 1000),
  ])
  const choices = new Map<string, { id: string; name: string }>()
  for (const record of [...templates, ...snapshots]) {
    for (const activity of (record.data.activities ?? []) as Activity[]) {
      if (activity.enabled) choices.set(activity.key, { id: activity.key, name: record.name + " · " + activity.name })
    }
  }
  const activities = [...choices.values()]
  const path = journal ? "/dashboard/journal" : "/dashboard/planner"
  const href = (date: string, range = week ? "week" : "day") => path + "?" + new URLSearchParams({ day: date, view: range })
  return <div className="prep-stack">
    <header className="page-heading"><h1>{journal ? "Study journal" : "Daily planner"}</h1><p>{journal ? "Review your preparation and save a private reflection." : "Plan objectives and track the time you actually study."}</p></header>
    <section className="surface prep-panel">
      <div className="prep-heading"><h2><CalendarDays size={19} />{day}</h2><div className="prep-links">
        <Link href={href(shiftDate(day, week ? -7 : -1))}>Previous</Link><Link href={href(today)}>Today</Link><Link href={href(shiftDate(day, week ? 7 : 1))}>Next</Link>
        {!journal && <Link href={href(day, week ? "day" : "week")}>{week ? "Day view" : "Week view"}</Link>}
      </div></div>
      <nav className="prep-calendar" aria-label="Calendar days">{dates.map(date => <Link key={date} href={href(date, "day")} aria-current={date === day ? "date" : undefined}>{date.slice(5)}</Link>)}</nav>
      <form className="prep-search"><input type="hidden" name="view" value={week ? "week" : "day"} /><label>Jump to date<input type="date" name="day" defaultValue={day} required /></label><button className="secondary-button">Go</button></form>
      <p>{objectives.filter(item => item.data.percent === 100).length} of {objectives.length} objectives complete · {total(objectives)} planned min · {total(sessions)} studied min · {practice.reduce((sum, row) => sum + Number(row.data.attempted ?? 0), 0)} attempts</p>
    </section>
    {journal ? <>
      <section className="surface prep-panel"><h2>Activity timeline</h2>{!history.length && <p>No activity recorded for this date.</p>}
        {history.map(row => <article className="prep-record" key={row.id}><h3>{String(row.data.type)}</h3><p>{row.name}</p>{row.chapter && <Link className="text-link" href={"/dashboard/syllabus/" + row.chapter}>Open chapter</Link>}</article>)}
      </section>
      <section className="surface prep-panel"><h2>Private journal entry</h2><SaveForm action={preparationAction} label="Save entry">
        <input type="hidden" name="operation" value="journal" /><input type="hidden" name="day" value={day} />
        <label>Journal<textarea name="notes" rows={8} maxLength={12000} defaultValue={String(entry?.data.text ?? "")} /></label>
      </SaveForm></section>
    </> : <>
      <section id="study-timer" className="surface prep-panel"><div className="prep-heading"><h2>Study timer</h2><Timer size={21} /></div>
        {active ? <div className="prep-timer"><p>{active.name} · {active.data.state === "paused" ? "Paused" : "In progress"}</p>
          <TimerClock since={Number(active.data.runningSince ?? 0)} elapsed={Number(active.data.elapsedMs ?? 0)} goal={Number(active.data.focusMinutes ?? 0)} />
          <div className="prep-links">{[active.data.state === "paused" ? "resume" : "pause", "finish", "cancel"].map(operation =>
            <RowAction key={operation} operation={operation} label={operation.charAt(0).toUpperCase() + operation.slice(1)} fields={{ id: active.id }} />)}</div>
          <p>Resume or cancel an abandoned session. Finished time can be corrected below.</p>
        </div> : <details className="prep-disclosure"><summary>Start a session</summary><PersonalEditor kind="start" day={day} chapters={library.chapters} subjects={library.subjects} /></details>}
        <details className="prep-disclosure"><summary>Record time manually</summary><PersonalEditor kind="session" day={day} chapters={library.chapters} subjects={library.subjects} /></details>
        {sessions.map(row => <details key={row.id} className="prep-disclosure"><summary>{row.name} · {String(row.data.minutes)} min · {row.day}</summary><PersonalEditor kind="session" row={row} day={day} chapters={library.chapters} subjects={library.subjects} /></details>)}
      </section>
      <section className="surface prep-panel"><h2>Objectives</h2>
        <details className="prep-disclosure"><summary>Add objective</summary><PersonalEditor kind="objective" day={day} chapters={library.chapters} subjects={library.subjects} resources={resources} activities={activities} /></details>
        {objectives.length === 0 && <p>No objectives scheduled for this period.</p>}
        {objectives.map(row => <details key={row.id} className="prep-disclosure"><summary>{row.name} · {row.day} · {String(row.data.percent)}%</summary>
          <PersonalEditor kind="objective" row={row} day={day} chapters={library.chapters} subjects={library.subjects} resources={resources} activities={activities} />
          <RowAction operation="archive" label="Cancel objective" fields={{ kind: "objective", id: row.id }} />
        </details>)}
        {!!overdue.length && <><h3>Overdue</h3>{overdue.map(row => <details key={row.id} className="prep-disclosure"><summary>{row.name} · {row.day}</summary><PersonalEditor kind="objective" row={row} day={day} chapters={library.chapters} subjects={library.subjects} resources={resources} activities={activities} /></details>)}</>}
        {upcoming.length > 0 && <><h3>Upcoming</h3><ul>{upcoming.map(row =>
          <li key={row.id}><Link className="text-link" href={href(row.day, "day")}>{row.name} · {row.day}</Link></li>,
        )}</ul></>}
      </section>
      {!!practice.length && <section className="surface prep-panel"><h2>Practice recorded</h2>{practice.map(row => <p key={row.id}>{row.name} · {String(row.data.attempted)} attempted</p>)}</section>}
      {entry && <section className="surface prep-panel"><h2>Journal</h2><p className="prep-notes">{String(entry.data.text)}</p></section>}
    </>}
  </div>
}

export async function AnalyticsWorkspace({ query }: { query: Query }) {
  const { account, owner, today } = await workspace()
  const period = query.period === "7" ? 7 : query.period === "1" ? 1 : 30
  const metrics = await analytics(owner, today, period, account.preparationStartDate)
  return <div className="prep-stack"><header className="page-heading"><h1>Analytics</h1><p>Preparation activity and recorded practice.</p></header>
    <nav className="prep-tabs" aria-label="Practice reporting period">
      {[1, 7, 30].map(days => <Link key={days} href={"/dashboard/analytics?period=" + days} aria-current={period === days ? "page" : undefined}>{days === 1 ? "Practice today" : "Practice · Last " + days + " days"}</Link>)}
    </nav>
    <Stats metrics={metrics} />
    <section className="surface prep-panel"><h2>Last seven days</h2><StudyChart points={metrics.week} unit="min" /></section>
  </div>
}

export function Stats({ metrics }: { metrics: Awaited<ReturnType<typeof analytics>> }) {
  const dayCount = (count: number) => count + (count === 1 ? " day" : " days")
  const numbers = [
    ["Study today", metrics.todayMinutes + " min"], ["Last 7 days", metrics.weeklyMinutes + " min"], ["Last 30 days", metrics.monthlyMinutes + " min"],
    ["Questions attempted", metrics.attempts], ["Practice accuracy", metrics.attempts ? metrics.accuracy + "%" : "—"],
    ["Objectives completed today", metrics.objectives], ["Current streak", dayCount(metrics.current)], ["Longest streak", dayCount(metrics.best)],
  ]
  return <dl className="prep-metric-strip">{numbers.map(([label, value]) => <div key={label} className="surface prep-mini"><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

export function WorkspaceShortcuts() {
  return <nav className="prep-links" aria-label="Preparation shortcuts"><Link href="/dashboard/exams"><BookOpen size={17} /> Choose exams</Link>
    <Link href="/dashboard/planner"><CalendarDays size={17} /> Open planner</Link><Link href="/dashboard/resources"><LibraryBig size={17} /> Resources</Link></nav>
}

