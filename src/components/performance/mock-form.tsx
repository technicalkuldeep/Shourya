"use client"
import Link from "next/link"
import { useActionState, useEffect, useState } from "react"
import { ArrowUpRight, Plus } from "lucide-react"
import { saveMock } from "@/app/dashboard/mock-actions"
import { WorkspaceDialog } from "@/components/ui/dialog"
import { SaveForm } from "@/components/preparation/forms"
import { providers, testTypes, ratio, type MockResult } from "@/lib/preparation/performance"

type Choice = { id: string; name: string }
type Option = { exam: string; variant: string; subjects: (Choice & { chapters: Choice[] })[] }
export type SavedMock = MockResult & { id: string; revision: number }
type FormProps = { exams: Choice[]; variants: (Choice & { exam: string })[]; options: Option[]; today: string; active: string; activeVariant?: string }

function MockForm({ row, entry, exams, variants, options, active, activeVariant, today, onSaved }: FormProps & { row?: SavedMock; entry: string; onSaved: () => void }) {
  const [exam, setExam] = useState(row?.exam ?? active)
  const [variant, setVariant] = useState(row?.variant ?? activeVariant ?? "")
  const [type, setType] = useState(row?.type ?? "Full-length")
  const [provider, setProvider] = useState(row?.provider ?? "Testbook")
  const [subject, setSubject] = useState(row?.subject ?? "")
  const [checkedChapters, setCheckedChapters] = useState(row?.chapters ?? [])
  const [status, submit, pending] = useActionState(saveMock, "")
  const subjects = options.find(item => item.exam === exam && item.variant === variant)?.subjects ?? []
  const chapters = subjects.find(item => item.id === subject)?.chapters ?? []
  const currentChapters = row?.exam === exam && row.variant === variant && row.subject === subject ? row.chapters : []
  const retained = currentChapters.filter(key => !chapters.some(item => item.id === key))
  useEffect(() => { if (status === "Saved.") onSaved() }, [status, onSaved])
  return <form className="prep-form mock-form" action={submit}>
    <input type="hidden" name="id" value={entry} /><input type="hidden" name="revision" value={row?.revision ?? 0} />
    <label>Test name<input name="title" defaultValue={row?.title} required maxLength={150} /></label>
    <div className="target-choices">
      <label>Examination<select name="exam" value={exam} onChange={event => { setExam(event.target.value); setVariant(""); setSubject("") }} required>{!exams.some(item => item.id === exam) && <option value={exam}>{exam ? "Archived examination" : "Choose an examination"}</option>}{exams.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Test type<select name="type" value={type} onChange={event => setType(event.target.value as MockResult["type"])}>{testTypes.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Provider<select name="provider" value={provider} onChange={event => setProvider(event.target.value as MockResult["provider"])}>{providers.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Test date<input type="date" name="day" defaultValue={row?.day ?? today} required /></label>
      {variants.some(item => item.exam === exam) ? <label>CDS option<select name="variant" value={variant} onChange={event => { setVariant(event.target.value); setSubject("") }}><option value="">IMA, INA and AFA</option>{variants.filter(item => item.exam === exam).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label> : <input type="hidden" name="variant" value={variant} />}
      {type !== "Full-length" ? <label>Subject<select name="subject" value={subject} onChange={event => setSubject(event.target.value)} required><option value="">Choose a subject</option>{subject && !subjects.some(item => item.id === subject) && <option value={subject}>Archived subject</option>}{subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label> : <input type="hidden" name="subject" value="" />}
    </div>
    {provider === "Other" ? <label>Provider name<input name="customProvider" defaultValue={row?.customProvider} required maxLength={150} /></label> : <input name="customProvider" type="hidden" value="" />}
    {type === "Chapter" && subject && <fieldset className="mock-chapters"><legend>Chapters</legend>
      {chapters.map(item => <label key={item.id}><input type="checkbox" name="chapter" value={item.id} checked={checkedChapters.includes(item.id)} onChange={event => setCheckedChapters(event.target.checked ? [...checkedChapters, item.id] : checkedChapters.filter(id => id !== item.id))} />{item.name}</label>)}
      {retained.map(item => <input key={item} type="hidden" name="chapter" value={item} />)}
      {retained.length > 0 && <small>Previously linked archived chapters will be retained.</small>}
    </fieldset>}
    <div className="mock-scores">
      <label>Questions attempted<input name="attempted" type="number" min="0" defaultValue={row?.attempted} required /></label>
      <label>Marks obtained<input name="obtained" type="number" step="any" defaultValue={row?.obtained} required /></label>
      <label>Maximum marks<input name="maximum" type="number" step="any" min="0" defaultValue={row?.maximum} required /></label>
    </div>
    <details><summary>Optional result details</summary><div className="target-choices">
      <label>Correct answers<input name="correct" type="number" min="0" defaultValue={row?.correct} /></label>
      <label>Incorrect answers<input name="incorrect" type="number" min="0" defaultValue={row?.incorrect} /></label>
      <label>Total available questions<input name="total" type="number" min="0" defaultValue={row?.total} /></label>
      <label>Time taken in minutes<input name="minutes" type="number" min="0" max="1440" defaultValue={row?.minutes} /></label>
      <label>Test URL<input name="url" type="url" defaultValue={row?.url} /></label>
      <label>Personal remarks<textarea name="remarks" maxLength={2000} defaultValue={row?.remarks} /></label>
    </div></details>
    {(type === "Full-length" || type === "Chapter") && <details><summary>Optional score breakdown</summary>
      {(type === "Full-length" ? subjects : chapters.filter(item => checkedChapters.includes(item.id))).map(item => {
        const score = row?.breakdown?.find(entry => entry.ref === item.id)
        return <fieldset className="target-choices" key={item.id}><legend>{item.name}</legend>
          <label>Marks obtained<input type="number" name={"obtained-" + item.id} step="any" defaultValue={score?.obtained} /></label>
          <label>Maximum marks<input type="number" name={"maximum-" + item.id} step="any" min="0" defaultValue={score?.maximum} /></label>
        </fieldset>
      })}
      {row?.breakdown?.filter(item => !subjects.some(subject => subject.id === item.ref) && !chapters.some(chapter => chapter.id === item.ref) && row.exam === exam && row.variant === variant && row.subject === subject && row.type === type).map(item => <div key={item.ref}>
        <input type="hidden" name={"obtained-" + item.ref} value={item.obtained} /><input type="hidden" name={"maximum-" + item.ref} value={item.maximum} />
      </div>)}
    </details>}
    <button className="primary-button" disabled={pending}>{pending ? "Saving…" : "Save test"}</button>
    {status && status !== "Saved." && <p role="alert">{status}</p>}
  </form>
}

export function MockControls(props: FormProps & { row?: SavedMock }) {
  const [entry, setEntry] = useState("")
  const [remove, setRemove] = useState(false)
  const [status, setStatus] = useState("")
  const { row } = props
  return <><button type="button" className={row ? "secondary-button compact-control" : "primary-button compact-control"} onClick={() => { setStatus(""); setEntry(row?.id ?? crypto.randomUUID().replaceAll("-", "").slice(0, 24)) }}>{row ? "Edit" : <><Plus size={15} /> Record test</>}</button>
    {row?.url && <Link className="text-link" href={row.url} target="_blank" rel="noopener noreferrer">Open result <ArrowUpRight size={12} /></Link>}
    {row && <button type="button" className="secondary-button compact-control" onClick={() => setRemove(true)}>Remove</button>}
    {status && <span role="status">{status}</span>}
    <WorkspaceDialog open={!!entry} onOpenChange={value => { if (!value) setEntry("") }} title={row ? "Edit test" : "Record a test"}>
      {entry && <MockForm {...props} key={entry} entry={entry} onSaved={() => { setEntry(""); setStatus("Test saved.") }} />}
    </WorkspaceDialog>
    {row && <WorkspaceDialog open={remove} onOpenChange={setRemove} title="Remove test result?">
      <p>The result will be removed from your test history and charts.</p>
      <SaveForm action={saveMock} label="Confirm removal"><input type="hidden" name="id" value={row.id} /><input type="hidden" name="revision" value={row.revision} /><input type="hidden" name="operation" value="delete" /></SaveForm>
    </WorkspaceDialog>}
  </>
}

export function MockScore({ row }: { row: SavedMock }) {
  return <span><strong>{row.obtained}</strong> / {row.maximum} <small>· {ratio(row.obtained, row.maximum)}%</small></span>
}


