"use client"
import Link from "next/link"
import { startTransition, useActionState, useEffect, useRef, useState } from "react"
import { ArrowUpRight, BriefcaseBusiness, Columns3, Download, Plus, Search, Star } from "lucide-react"
import { CredentialPanel } from "./credentials"
import { WorkspaceDialog } from "@/components/ui/dialog"
import { saveApplication } from "@/app/dashboard/applications/actions"
import { categories, statuses, examStatuses, outcomes, entryExamStatuses, entryResults, isUpcoming, type ApplicationRow } from "@/lib/applications/rules"

const money = (number: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(number)
const dash = "—"
const dateLabel = (row: ApplicationRow) => row.examDate || (row.dateMode === "Tentative month" && row.examMonth ? row.examMonth + " · tentative" : "To be announced")
function external(url: string, label: string) {
  if (!url) return dash
  if (url.startsWith("http:")) return <button type="button" className="text-link" onClick={() => {
    if (window.confirm("This link uses HTTP. Information entered there may travel without encryption. Open it?")) window.open(url, "_blank", "noopener,noreferrer")
  }}>{label}<ArrowUpRight size={12} /></button>
  return <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={12} /></a>
}
const columns = [
  ["number", "#"], ["star", "Star"], ["name", "Examination"], ["role", "Job role"], ["category", "Category"], ["eligibility", "Eligibility"], ["syllabus", "Syllabus"],
  ["exam", "Expected exam"], ["ssb", "Expected SSB"], ["status", "Status"], ["applied", "Applied"], ["portal", "Login portal"], ["fees", "Fees"], ["examStatus", "Exam status"], ["attempt", "Actual attempt"], ["score", "Score"], ["result", "Final result"], ["documents", "Documents"], ["remarks", "Remarks"], ["actions", "Actions"],
] as const
type Column = typeof columns[number][0]
const defaults: Column[] = ["number", "star", "name", "role", "category", "exam", "status", "examStatus", "actions"]
const sortable: Partial<Record<Column, string>> = { name: "name", applied: "applied", exam: "exam", status: "status", fees: "fees", score: "score" }

function resultLabel(result: ApplicationRow["result"]) {
  return result === "Awaiting Result" ? "Pending" : result === "Shortlisted for Next Stage" ? "Shortlisted" : result
}

function ApplicationDetails({ row, scope, credentialsEnabled, startCredentials, onEdit, onOperation }: {
  row: ApplicationRow; scope: string; credentialsEnabled: boolean; startCredentials: boolean; onEdit: () => void
  onOperation: (value: "archive" | "restore" | "delete") => void
}) {
  const item = (label: string, value: React.ReactNode) => <div><dt>{label}</dt><dd>{value || value === 0 ? value : dash}</dd></div>
  return <>
    <div className="application-details">
      <div className="application-detail-header">
        <span>{[row.role, row.category].filter(Boolean).join(" ? ")}</span>
        <span className="application-chip" data-live={row.status === "Live"}>{row.status}</span>
        <span className="application-chip">{row.examStatus}</span>
      </div>
      <section><h3>Application information</h3><dl>
        {item("Application date", row.applied)}{item("Expected examination date", dateLabel(row))}
        {row.category === "Defence" && item("Expected SSB month", row.ssbMonth)}
        {item("Fees", row.fees == null ? null : money(row.fees))}
        {item("Eligibility", row.eligibility)}{item("Syllabus", row.syllabus)}
      </dl></section>
      <section><h3>Recruitment portal</h3><dl>
        {item("Login portal", external(row.portal, "Open portal"))}
        {item("Supporting documents", external(row.documents, "Open documents"))}
      </dl>
        {credentialsEnabled && <CredentialPanel id={row.id} scope={scope} startOpen={startCredentials} />}
      </section>
      <section><h3>Examination outcome</h3><dl>
        {item("Total examination marks", row.maxScore)}{item("Marks attempted", row.marksAttempted)}
        {item("Score obtained", row.score)}{item("Final result", row.resultText || resultLabel(row.result))}
        {row.attempted != null && item("Questions attempted", row.attempted)}
        {row.actualDate && item("Actual examination date", row.actualDate)}
        {row.attemptNotes && item("Attempt notes", row.attemptNotes)}
        {row.outcomeNotes && item("Outcome notes", row.outcomeNotes)}
      </dl></section>
    </div>
    <div className="application-entry-footer">
      {row.archived && <button className="secondary-button compact-control" onClick={() => onOperation("delete")}>Permanently delete</button>}
      <button className="secondary-button compact-control" onClick={() => onOperation(row.archived ? "restore" : "archive")}>{row.archived ? "Restore" : "Archive"}</button>
      <button className="primary-button compact-control" onClick={onEdit}>Edit Details</button>
    </div>
  </>
}

function Editor({ row, entry, today, credentialsEnabled, onSaved, onCancel }: { row?: ApplicationRow; entry: string; today: string; credentialsEnabled: boolean; onSaved: (openCredentials: boolean) => void; onCancel: () => void }) {
  const [category, setCategory] = useState<string>(row?.category ?? categories[0])
  const [message, submit, pending] = useActionState(saveApplication, "")
  const [examStatus, setExamStatus] = useState<string>(row?.examStatus ?? "Pending")
  const storedResult = row && resultLabel(row.result)
  const legacyResult = row && ((row.resultText && row.result !== "Other") || !entryResults.some(item => item === storedResult))
  const [result, setResult] = useState<string>(legacyResult ? "" : storedResult ?? "Pending")
  const legacyStatus = row?.examStatus && !entryExamStatuses.some(status => status === row.examStatus) ? row.examStatus : undefined
  const credentialIntent = useRef(false)
  useEffect(() => { if (message === "Saved.") onSaved(credentialIntent.current) }, [message, onSaved])
  const marks = (name: string, label: string, value?: number | null) => <label>{label}<input name={name} type="number" step="any" min={name === "score" ? undefined : 0} defaultValue={value ?? ""} /></label>
  const field = (name: keyof ApplicationRow, label: string, type = "text", wide = false) => <label className={wide ? "entry-wide" : undefined}>{label}<input name={name} type={type} step={type === "number" ? ".01" : undefined} min={type === "number" ? 0 : undefined} defaultValue={String(row?.[name] ?? "")} /></label>
  return <form className="application-entry" onSubmit={event => { event.preventDefault(); if (pending) return; const data = new FormData(event.currentTarget); credentialIntent.current = data.has("openCredentials"); startTransition(() => submit(data)) }}>
    <input type="hidden" name="id" value={entry} /><input type="hidden" name="revision" value={row?.revision ?? 0} />
    <fieldset disabled={pending}>
      <label>Examination name<input name="name" defaultValue={row?.name} required maxLength={160} /></label>
      <label>Job role<input name="role" defaultValue={row?.role} maxLength={160} /></label>
      <label>Category<select name="category" value={category} onChange={event => setCategory(event.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Application date<input name="applied" type="date" defaultValue={row?.applied ?? today} /></label>
      <label>Application status<select name="status" defaultValue={row?.status ?? "Live"}>{statuses.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Exam status<select name="examStatus" value={legacyStatus && examStatus === legacyStatus ? "" : examStatus} onChange={event => setExamStatus(event.target.value)}>{legacyStatus && <option value="">{legacyStatus} (keep)</option>}{entryExamStatuses.map(item => <option key={item}>{item}</option>)}</select></label>
      {field("examDate", "Expected examination date", "date")}
      {category === "Defence" && field("ssbMonth", "Expected SSB month", "month")}
      <label>Eligibility<textarea name="eligibility" rows={2} maxLength={3000} defaultValue={row?.eligibility} /></label>
      <label>Syllabus<textarea name="syllabus" rows={2} maxLength={3000} defaultValue={row?.syllabus} /></label>
      {field("portal", "Login portal URL", "url", true)}
      {credentialsEnabled && <label className="entry-wide application-credential-option"><input type="checkbox" name="openCredentials" /> Open credentials after saving</label>}
      {field("fees", "Application fees (INR)", "number")}
      <label>Final result<select name="resultChoice" value={result} onChange={event => setResult(event.target.value)}>
        {legacyResult && <option value="">{row?.resultText || storedResult} (keep)</option>}
        {entryResults.map(option => <option key={option}>{option}</option>)}
      </select></label>
      {result === "Other" && <label className="entry-wide">Outcome description<input name="resultText" maxLength={300} defaultValue={row?.resultText ?? ""} /></label>}
      {examStatus === "Completed" && <details className="entry-wide application-performance" open={row?.maxScore != null || row?.marksAttempted != null || row?.score != null || undefined}>
        <summary>Examination marks (optional)</summary>
        <div>{marks("totalMarks", "Total examination marks", row?.maxScore)}
          {marks("marksAttempted", "Marks attempted", row?.marksAttempted)}
          {marks("score", "Score obtained", row?.score)}</div>
      </details>}
      {field("documents", "Supporting documents (Google Drive URL)", "url", true)}
    </fieldset>
    {message && message !== "Saved." && <p role="alert">{message}</p>}
    <div className="application-entry-footer">
      <button type="button" className="secondary-button compact-control" disabled={pending} onClick={onCancel}>Cancel</button>
      <button className="primary-button compact-control" disabled={pending}>{pending ? "Saving?" : "Save application"}</button>
    </div>
  </form>
}

function ApplicationStar({ row }: { row: ApplicationRow }) {
  const [message, submit, pending] = useActionState(saveApplication, "")
  const label = (row.starred ? "Unstar " : "Star ") + row.name
  return <form action={submit} className="application-star">
    <input type="hidden" name="id" value={row.id} />
    <input type="hidden" name="revision" value={row.revision} />
    <input type="hidden" name="operation" value={row.starred ? "unstar" : "star"} />
    <button className="icon-button" aria-label={label} title={label} aria-pressed={Boolean(row.starred)} disabled={pending}><Star size={16} /></button>
    {message && message !== "Saved." && <small role="alert">{message}</small>}
  </form>
}

function RecordOperation({ row, operation, onSaved }: { row: ApplicationRow; operation: "archive" | "restore" | "delete"; onSaved: () => void }) {
  const [message, submit, pending] = useActionState(saveApplication, "")
  useEffect(() => { if (message === "Saved.") onSaved() }, [message, onSaved])
  return <form action={submit} className="prep-form">
    <input type="hidden" name="id" value={row.id} /><input type="hidden" name="revision" value={row.revision} /><input type="hidden" name="operation" value={operation} />
    <p>{operation === "delete" ? "Permanently remove this archived application?" : operation === "archive" ? "Move this application to the archive?" : "Return this application to the workspace?"}</p>
    <button className="primary-button compact-control" disabled={pending}>{operation === "delete" ? "Confirm permanent deletion" : operation === "archive" ? "Confirm archive" : "Confirm restore"}</button>
    {message && message !== "Saved." && <p role="alert">{message}</p>}
  </form>
}

export function ApplicationsWorkspace({ rows, today, scope, credentialsEnabled }: { rows: ApplicationRow[]; today: string; scope: string; credentialsEnabled: boolean }) {
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState("Current")
  const [filters, setFilters] = useState({ category: "", status: "", examStatus: "", result: "", exam: "", applied: "" })
  const [sort, setSort] = useState("added")
  const [ascending, setAscending] = useState(false)
  const [visible, setVisible] = useState<Column[]>(defaults)
  const tableRegion = useRef<HTMLDivElement>(null)
  const [tableOverflow, setTableOverflow] = useState(true)
  const [entry, setEntry] = useState("")
  const opener = useRef<HTMLElement | null>(null)
  const [operation, setOperation] = useState<"details" | "edit" | "archive" | "restore" | "delete">("details")
  const [startCredentials, setStartCredentials] = useState(false)
  const [status, setStatus] = useState("")
  useEffect(() => {
    const region = tableRegion.current
    const table = region?.querySelector("table")
    if (!region || !table) return
    const observer = new ResizeObserver(() => setTableOverflow(table.getBoundingClientRect().width > region.clientWidth + 1))
    observer.observe(region)
    observer.observe(table)
    return () => observer.disconnect()
  }, [rows, query, mode, filters, visible])
  const active = rows.filter(row => !row.archived)
  const current = rows.find(row => row.id === entry)
  const chosen = columns.filter(([key]) => visible.includes(key) && !(key === "ssb" && filters.category === "Government Job"))
  const filtered = rows.filter(row => (mode === "Archived" ? row.archived : !row.archived) &&
    (mode !== "Upcoming" || isUpcoming(row, today)) && (mode !== "Starred" || row.starred) &&
    (!query.trim() || (row.name + " " + row.role).toLowerCase().includes(query.trim().toLowerCase())) &&
    (!filters.category || row.category === filters.category) && (!filters.status || row.status === filters.status) &&
    (!filters.examStatus || row.examStatus === filters.examStatus) && (!filters.result || row.result === filters.result) &&
    (!filters.exam || (row.examDate || (row.dateMode === "Tentative month" ? row.examMonth : "")).startsWith(filters.exam)) && (!filters.applied || row.applied.startsWith(filters.applied)))
  const compare = (row: ApplicationRow) => sort === "exam" ? row.examDate || (row.dateMode === "Tentative month" ? row.examMonth : "") || null : row[sort as keyof ApplicationRow]
  if (sort !== "added") filtered.sort((a, b) => {
    const left = compare(a), right = compare(b)
    if (left == null || left === "") return right == null || right === "" ? 0 : 1
    if (right == null || right === "") return -1
    return (typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right))) * (ascending ? 1 : -1)
  })
  const open = (id: string, next: "details" | "edit" = "details") => { opener.current = document.activeElement as HTMLElement | null; setEntry(id); setOperation(next); setStartCredentials(false); setStatus("") }
  const saved = (openCredentials = false) => { setStartCredentials(openCredentials); if (operation === "edit") setOperation("details"); else setEntry(""); setStatus("Application saved.") }
  const filter = (key: keyof typeof filters, label: string, options: readonly string[]) => <label key={key}>{label}<select value={filters[key]} onChange={event => setFilters({ ...filters, [key]: event.target.value })}><option value="">All</option>{options.map(option => <option key={option}>{option}</option>)}</select></label>
  const sortBy = (key: string) => { setAscending(key === sort ? !ascending : key === "name" || key === "exam"); setSort(key) }
  const currency = money(active.reduce((sum, row) => sum + Math.round((row.fees ?? 0) * 100), 0) / 100)
  function cell(row: ApplicationRow, key: Column, index: number) {
    switch (key) {
      case "number": return index + 1
      case "star": return <ApplicationStar row={row} />
      case "name": return <button className="application-name" onClick={() => open(row.id)}>{row.name}</button>
      case "eligibility": return <>{row.eligibility || dash} {external(row.eligibilityUrl, "Reference")}</>
      case "syllabus": return <>{row.syllabus || dash} {external(row.syllabusUrl, "Syllabus")}</>
      case "exam": return dateLabel(row)
      case "ssb": return row.category === "Defence" && row.ssbMonth || dash
      case "status": return <span className="application-chip" data-live={row.status === "Live"}>{row.status}</span>
      case "portal": return external(row.portal, "Open portal")
      case "documents": return external(row.documents, "Open documents")
      case "fees": return row.fees === null ? dash : money(row.fees)
      case "result": return row.resultText || resultLabel(row.result)
      case "attempt": return row.attempted ?? (row.actualDate || dash)
      case "score": return row.score === null ? dash : row.score + (row.maxScore === null ? "" : " / " + row.maxScore)
      case "actions": return <button className="secondary-button compact-control" onClick={() => open(row.id)}>Full details</button>
      default: return row[key] || dash
    }
  }
  return <div className="applications-workspace">
    <header className="intel-heading"><div><small>Private workspace</small><h1>Exam Applications</h1></div><div className="prep-links"><Link className="secondary-button compact-control" href="/dashboard/applications/export" download prefetch={false}><Download size={15} /> Export CSV</Link><button className="primary-button compact-control" onClick={() => open(crypto.randomUUID(), "edit")}><Plus size={16} /> New application</button></div></header>
    <dl className="application-stats">{[
      ["Applications", active.length], ["Live", active.filter(row => row.status === "Live").length], ["Completed", active.filter(row => row.status === "Completed").length],
      ["Upcoming exams", active.filter(row => isUpcoming(row, today)).length], ["Pending results", active.filter(row => row.result === "Awaiting Result").length], ["Known fees paid", currency],
    ].map(([label, number]) => <div key={label}><dt>{label}</dt><dd>{number}</dd></div>)}</dl>
    <div className="application-toolbar">
      <div className="segment-strip" aria-label="Application view">{["Current", "Upcoming", "Starred", "Archived"].map(item => <button key={item} aria-pressed={mode === item} onClick={() => setMode(item)}>{item}</button>)}</div>
      <label className="application-search"><Search size={15} /><input type="search" placeholder="Find an application" aria-label="Search applications" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <details className="application-options"><summary>Filters</summary><div className="intel-filters">
        {filter("category", "Category", categories)}{filter("status", "Application status", statuses)}{filter("examStatus", "Exam status", examStatuses)}{filter("result", "Final result", outcomes)}
        <label>Exam month<input type="month" value={filters.exam} onChange={event => setFilters({ ...filters, exam: event.target.value })} /></label>
        <label>Applied month<input type="month" value={filters.applied} onChange={event => setFilters({ ...filters, applied: event.target.value })} /></label>
        <label>Sort by<select value={sort} onChange={event => sortBy(event.target.value)}><option value="added">Order added</option>{Object.entries(sortable).map(([key, value]) => <option key={key} value={value}>{columns.find(([name]) => name === key)?.[1]}</option>)}</select></label>
      </div></details>
      <details className="application-options"><summary><Columns3 size={15} /> Columns</summary><div className="application-column-list">{columns.filter(([key]) => key !== "name").map(([key, label]) => <label key={key}><input type="checkbox" checked={visible.includes(key)} onChange={event => setVisible(event.target.checked ? [...visible, key] : visible.filter(item => item !== key))} />{label}</label>)}</div></details>
    </div>
    {status && <p role="status">{status}</p>}
    {filtered.length ? <>
      <div ref={tableRegion} data-overflow={tableOverflow} className="application-table-scroll" role="region" tabIndex={0} aria-label="Application table"><table className="application-table"><thead><tr>{chosen.map(([key, label]) => <th scope="col" key={key} data-col={key} aria-sort={sortable[key] === sort ? ascending ? "ascending" : "descending" : undefined}>{sortable[key] ? <button onClick={() => sortBy(sortable[key]!)}>{label}{sort === sortable[key] && (ascending ? " ↑" : " ↓")}</button> : label}</th>)}</tr></thead>
        <tbody>{filtered.map((row, index) => <tr key={row.id}>{chosen.map(([key]) => key === "name" ? <th scope="row" data-col={key} key={key}>{cell(row, key, index)}</th> : <td key={key} data-col={key}>{cell(row, key, index)}</td>)}</tr>)}</tbody></table></div>
      <div className="application-mobile-list">{filtered.map(row => <article key={row.id}><div><button className="application-name" onClick={() => open(row.id)}>{row.name}</button><p>{row.role} · {row.category}</p><small>{dateLabel(row)}</small></div><ApplicationStar row={row} /><span className="application-chip" data-live={row.status === "Live"}>{row.status}</span></article>)}</div>
    </> : <div className="application-empty"><BriefcaseBusiness size={25} /><h2>{active.length || mode !== "Current" ? "No matching applications" : "Start your application record"}</h2><p>{active.length || mode !== "Current" ? "Choose a different view or adjust your filters." : "Add the examination name and category. The other details can wait."}</p></div>}
    <WorkspaceDialog className={operation === "details" || operation === "edit" ? "application-entry-dialog" : undefined} restoreFocus={() => opener.current?.focus()} open={!!entry} onOpenChange={value => { if (!value) setEntry("") }} title={operation === "edit" ? (current ? "Edit " + current.name : "New application") : operation === "details" ? current?.name ?? "Application details" : "Manage application"}>
      {entry && operation === "edit" && <Editor key={entry} row={current} entry={entry} today={today} credentialsEnabled={credentialsEnabled} onSaved={saved} onCancel={() => current ? setOperation("details") : setEntry("")} />}
      {current && (operation === "details" ? <ApplicationDetails scope={scope} row={current} credentialsEnabled={credentialsEnabled} startCredentials={startCredentials} onEdit={() => { setStartCredentials(false); setOperation("edit") }} onOperation={setOperation} /> :
        operation !== "edit" && <RecordOperation key={operation} row={current} operation={operation} onSaved={saved} />)}
    </WorkspaceDialog>
  </div>
}



