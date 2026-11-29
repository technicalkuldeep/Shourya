import Link from "next/link"
import { ChapterTable, type AdminChapter } from "./chapter-table"
import { listRecords, sharedOwner, preparationStore } from "@/services/preparation/store"
import { orderedChapters, chapterApplies } from "@/services/preparation/chapter-order"
import { allocationConflicts, examAvailable, examCode } from "@/lib/preparation/phase22"
import type { PreparationRecord } from "@/models/preparation"
import { simpleCatalogAction } from "@/app/admin/simple-actions"
import { SaveForm } from "./forms"
import { learnerExams } from "@/services/preparation/targets"
import { catalogue } from "@/services/preparation/read"
const types = ["YouTube video", "Notes", "Practice sheet", "Testbook", "Journey Extraordinary"]
export const primaryAdmin = { overview: "Overview", chapters: "Subjects & Chapters", exams: "Examinations", links: "Shared resources" }

function RecordInputs({ row }: { row?: PreparationRecord }) {
  return row && <><input type="hidden" name="id" value={row.id} /><input type="hidden" name="revision" value={row.revision} /></>
}
function LinksEditor({ subject, chapter = "", resources }: { subject: string; chapter?: string; resources: PreparationRecord[] }) {
  const rows = resources.filter(row => chapter ? row.chapter === chapter : !row.chapter && row.data.subject === subject)
  const base = <><input type="hidden" name="operation" value="resource" /><input type="hidden" name="subject" value={subject} /><input type="hidden" name="chapter" value={chapter} /></>
  const editor = (row?: PreparationRecord) => <SaveForm action={simpleCatalogAction} label={row ? "Save link" : "Add link"}>{base}<RecordInputs row={row} />
    <label>Type<select name="resourceType" defaultValue={String(row?.data.resourceType ?? "")}>{types.map(type => <option key={type}>{type}</option>)}</select></label>
    <label>URL<input type="url" name="url" defaultValue={String(row?.data.url ?? "")} placeholder="https://" required /></label>
    <details><summary>Link details</summary><label>Label<input name="name" defaultValue={row?.name} /></label><label>YouTube start in seconds<input type="number" name="timestamp" min="0" max="86400" defaultValue={Number(row?.data.timestamp ?? 0)} /></label></details>
  </SaveForm>
  return <div className="prep-stack">
    {rows.map(row => <div className="prep-record" key={row.id}><a className="text-link" href={String(row.data.url)} target="_blank" rel="noopener noreferrer">{row.name}</a>
      <details><summary>Edit link</summary>{editor(row)}<SaveForm action={simpleCatalogAction} label="Remove link">{base}<RecordInputs row={row} /><input type="hidden" name="archive" value="yes" /></SaveForm></details>
    </div>)}
    <details><summary>Add link</summary>{editor()}</details>
  </div>
}

export async function SimpleAdmin({ section, subjectId }: { section: keyof typeof primaryAdmin; subjectId?: string }) {
  const [library, db] = await Promise.all([catalogue(), preparationStore()])
  const [resources, sessions, chapters, mappings] = await Promise.all([
    listRecords(sharedOwner, { kind: "shared", archived: false }, 1000),
    listRecords(sharedOwner, { kind: "exam-session", archived: false }, 100),
    orderedChapters(true),
    db.find({ owner: sharedOwner, kind: "mapping" }).lean(),
  ])
  const exams = learnerExams(library)
  const canonical = [
    ["Mathematics", "Maths", "Math"], ["Reasoning"], ["General Knowledge", "GK"], ["English"],
  ]
  const mainSubjects = canonical.flatMap(([name, ...aliases]) => {
    const subject = library.subjects.find(row => [name, ...aliases].some(label => label.toLowerCase() === row.name.toLowerCase()))
    return subject ? [{ ...subject, name }] : []
  })
  const subjects = mainSubjects.length ? mainSubjects : library.subjects
  const subject = subjects.find(row => row.id === subjectId) ?? subjects[0]
  const applies = (row: PreparationRecord, code: "AFCAT" | "CDS") => {
    const name = library.subjects.find(item => item.id === row.data.subject)?.name ?? ""
    const exam = exams.find(item => examCode(item.name) === code)
    return exam ? chapterApplies(row, name, exam, mappings) : examAvailable(name, code)
  }
  const allocation = chapters.filter(row => !row.archived && applies(row, "AFCAT")).reduce((sum, row) => sum + (Number((row.data.expected as AdminChapter["expected"] | undefined)?.AFCAT) || 0), 0)
  const conflicts = [...new Set((["AFCAT", "CDS"] as const).flatMap(code => allocationConflicts(chapters.filter(row => !row.archived && applies(row, code)).map(row => ({
    name: row.name, expected: (row.data.expected as AdminChapter["expected"] | undefined)?.[code] ?? null,
    limit: (row.data.estimateLimits as AdminChapter["limits"] | undefined)?.[code],
  }))).map(topic => code + " " + topic)))]
  const rows: AdminChapter[] = chapters.filter(row => row.data.subject === subject?.id).map(row => ({
    id: row.id, revision: row.revision, name: row.name, archived: row.archived, afcat: applies(row, "AFCAT"), cds: applies(row, "CDS"),
    expected: (row.data.expected ?? {}) as AdminChapter["expected"],
    availableResources: ["YouTube video", "Notes"].filter(type => Boolean((row.data.quickLinks as Record<string, string> | undefined)?.[type]) || resources.some(link => link.data.resourceType === type && (link.chapter === row.id || !link.chapter && link.data.subject === row.data.subject))),
    limits: (row.data.estimateLimits ?? {}) as AdminChapter["limits"],
    links: Object.fromEntries(["YouTube video", "Notes", "Practice sheet", "Testbook", "Journey Extraordinary", "Additional lecture"].map(type => {
      const local = row.data.quickLinks as Record<string, string> | undefined
      const legacy = resources.find(link => link.chapter === row.id && link.data.resourceType === type && !link.data.timestamp)
      return [type, local?.[type] ?? String(legacy?.data.url ?? "")]
    })),
    source: String(row.data.estimateSource ?? ""), notes: String(row.data.estimateNotes ?? ""),
  }))
  return <div className="prep-stack phase22-admin">
    <nav className="segment-strip" aria-label="Administration sections">{Object.entries(primaryAdmin).map(([key, label]) => <Link aria-current={key === section ? "page" : undefined} key={key} href={"/admin?section=" + key}>{label}</Link>)}<Link href="/admin?section=advanced">Advanced</Link></nav>
    {section === "overview" && <section className="surface prep-panel"><div className="prep-heading"><h2>Preparation catalogue</h2><Link className="secondary-button compact-control" href="/admin?section=chapters">Manage chapters</Link></div>
      <dl className="prep-stats"><div><dt>Subjects</dt><dd>{subjects.length}</dd></div><div><dt>Active chapters</dt><dd>{library.chapters.length}</dd></div><div><dt>Exam sessions</dt><dd>{sessions.length}</dd></div></dl>
    </section>}
    {(section === "chapters" || section === "links") && <section className="surface prep-panel">
      <h2>{primaryAdmin[section]}</h2>
      <nav className="segment-strip" aria-label="Subjects">{subjects.map(row => <Link href={"/admin?section=" + section + "&subject=" + row.id} key={row.id} aria-current={row.id === subject?.id ? "page" : undefined}>{row.name}</Link>)}</nav>
      {subject && (section === "chapters"
        ? <ChapterTable key={subject.id} subject={subject.id} revision={subject.revision} rows={rows} reasoning={subject.name === "Reasoning"} allocation={allocation} conflicts={conflicts} />
        : <LinksEditor subject={subject.id} resources={resources} />)}
    </section>}
    {section === "exams" && <section className="surface prep-panel"><h2>Examinations</h2>{exams.map(exam => <div key={exam.id}>
      <h3>{exam.name}</h3>{sessions.filter(row => row.data.exam === exam.id).map(row => <details key={row.id} className="prep-disclosure"><summary>{row.name}<small>{String(row.data.date || "To be announced")}</small></summary>
        <SaveForm action={simpleCatalogAction} label="Save session"><input type="hidden" name="operation" value="session" /><RecordInputs row={row} />
          <label>Session name<input name="name" defaultValue={row.name} required /></label>
          <div className="target-choices">{[["date", "Exam date"], ["opens", "Applications open"], ["closes", "Applications close"], ["notification", "Notification date"]].map(([key, label]) => <label key={key}>{label}<input name={key} type="date" defaultValue={String(row.data[key] ?? "")} /></label>)}</div>
          <label>Status<input name="status" defaultValue={String(row.data.status ?? "")} required /></label><label>Official source<input type="url" name="reference" defaultValue={String(row.data.reference ?? "")} /></label>
        </SaveForm>
      </details>)}
    </div>)}</section>}
  </div>
}





