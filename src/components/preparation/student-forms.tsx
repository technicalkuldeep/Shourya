import type { PreparationRecord } from "@/models/preparation"
import { preparationAction } from "@/app/dashboard/preparation-actions"
import { resourceTypes } from "@/config/preparation"
import { SaveForm } from "./forms"
import { newId } from "@/services/preparation/store"

export function Choose({ name, label, rows, value, multiple = false }: {
  name: string; label: string; rows: Pick<PreparationRecord, "id" | "name">[]; value?: string | string[]; multiple?: boolean
}) {
  return <label>{label}<select name={name} defaultValue={value ?? (multiple ? [] : "")} multiple={multiple}>
    {!multiple && <option value="">None</option>}
    {rows.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
  </select></label>
}

export function ProfileForm({ exams, variants, subjects, details, timezone }: {
  exams: PreparationRecord[]; variants: PreparationRecord[]; subjects: PreparationRecord[]; details?: PreparationRecord; timezone: string
}) {
  return <SaveForm action={preparationAction} label="Save study preferences">
    <input type="hidden" name="operation" value="profile" />
    <Choose name="selection" label="Examinations and variants" multiple value={details?.data.selections as string[] | undefined} rows={[
      ...exams, ...variants.filter(row => exams.some(exam => exam.id === row.data.exam)).map(row => ({ id: row.id, name: exams.find(exam => exam.id === row.data.exam)?.name + " · " + row.name })),
    ]} />
    <Choose name="priority" label="Priority subjects (optional)" multiple rows={subjects} value={details?.data.priorities as string[] | undefined} />
    <label>Daily target in minutes<input name="target" type="number" min={0} max={1440} defaultValue={Number(details?.data.target ?? 0)} required /></label>
    <label>Study timezone<input name="timezone" defaultValue={timezone} required list="prep-timezones" /></label>
    <datalist id="prep-timezones"><option>Asia/Kolkata</option><option>UTC</option>{Intl.supportedValuesOf("timeZone").map(zone => <option key={zone}>{zone}</option>)}</datalist>
  </SaveForm>
}

type EditorType = "resource" | "practice" | "objective" | "session" | "start"

export function PersonalEditor({ kind, row, chapter, day, chapters = [], subjects = [], providers = [], subtopics = [], resources = [], activities = [] }: {
  kind: EditorType; row?: PreparationRecord; chapter?: string; day: string;
  chapters?: PreparationRecord[]; subjects?: PreparationRecord[]; providers?: PreparationRecord[]; subtopics?: PreparationRecord[];
  resources?: PreparationRecord[]; activities?: { id: string; name: string }[];
}) {
  const data = row?.data ?? {}
  const numeric = (name: string, label: string, max = 100000) => <label>{label}<input name={name} type="number" min={0} max={max} defaultValue={Number(data[name] ?? (name === "order" ? Math.max(0, row?.order ?? 0) : 0))} required /></label>
  return <SaveForm action={preparationAction} label={kind === "start" ? "Start timer" : row ? "Save changes" : "Add record"}>
    <input type="hidden" name="operation" value={kind} />
    {!row && <input type="hidden" name="requestId" value={newId()} />}
    {row && <><input type="hidden" name="id" value={row.id} /><input type="hidden" name="revision" value={row.revision} /></>}
    <label>Title<input name="name" maxLength={150} defaultValue={row?.name ?? (["start", "session"].includes(kind) ? "Study session" : "")} required /></label>
    {chapter ? <input type="hidden" name="chapter" value={chapter} /> : <Choose name="chapter" label="Chapter" rows={chapters} value={row?.chapter} />}
    {subjects.length > 0 && <Choose name="subject" label="Subject" rows={subjects} value={String(data.subject ?? "")} />}
    {kind !== "start" && kind !== "resource" && <label>Date<input type="date" name="day" defaultValue={row?.day || day} required /></label>}
    {kind !== "start" && numeric("minutes", kind === "objective" ? "Planned minutes" : "Minutes", 1440)}
    {["start", "session"].includes(kind) && <label>Study activity<input name="activity" defaultValue={String(data.activity ?? "")} placeholder="Lecture, revision, timed session…" maxLength={150} /></label>}
    {kind === "start" && <label>Focus goal in minutes (optional)<input name="focusMinutes" type="number" min={0} max={1440} placeholder="25" /></label>}
    {["resource", "practice"].includes(kind) && <>
      <Choose name="provider" label="Provider" rows={providers} value={String(data.provider ?? "")} />
      <label>HTTPS link<input type="url" name="url" defaultValue={String(data.url ?? "")} /></label>
    </>}
    {kind === "resource" && <>
      <label>Resource type<select name="resourceType" defaultValue={String(data.resourceType ?? "YouTube video")}>{resourceTypes.map(type => <option key={type}>{type}</option>)}</select></label>
      {subtopics.length > 0 && <Choose name="subtopic" label="Subtopic" rows={subtopics} value={String(data.subtopic ?? "")} />}
      {numeric("timestamp", "Video timestamp in seconds")}
      {numeric("order", "Display order", 1000000)}
    </>}
    {kind === "practice" && <div className="prep-fields">
      {numeric("attempted", "Attempted")}{numeric("correct", "Correct")}{numeric("incorrect", "Incorrect")}{numeric("unattempted", "Unattempted")}
      <label>Score (optional)<input name="score" type="number" step="any" defaultValue={String(data.score ?? "")} /></label>
    </div>}
    {kind === "objective" && <>
      <label>Priority<select name="priority" defaultValue={String(data.priority ?? "Normal")}><option>Normal</option><option>High</option><option>Low</option></select></label>
      <div className="prep-fields">{numeric("percent", "Progress (%)", 100)}{numeric("target", "Target quantity")}{numeric("order", "Order", 1000000)}</div>
      {resources.length > 0 && <Choose name="resource" label="Linked resource" rows={resources} value={String(data.resource ?? "")} />}
      {activities.length > 0 && <Choose name="activity" label="Linked activity" rows={activities} value={String(data.activity ?? "")} />}
    </>}
    <label>Notes<textarea name="notes" defaultValue={String(data.notes ?? "")} maxLength={12000} rows={3} /></label>
  </SaveForm>
}

export function RowAction({ operation, label, fields = {} }: { operation: string; label: string; fields?: Record<string, string> }) {
  return <SaveForm action={preparationAction} className="prep-inline" label={label}>
    <input type="hidden" name="operation" value={operation} />
    {Object.entries(fields).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
  </SaveForm>
}
