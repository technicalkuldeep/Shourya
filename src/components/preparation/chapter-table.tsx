"use client"
import { useActionState, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { GripVertical, Pencil, Plus } from "lucide-react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { editChapter, reorderChapters } from "@/app/admin/chapter-actions"
import { overlapTopic } from "@/lib/preparation/phase22"
import { WorkspaceDialog } from "@/components/ui/dialog"

export type AdminChapter = {
  id: string
  revision: number
  name: string
  archived: boolean
  afcat: boolean
  cds: boolean
  expected: { AFCAT?: number | null; CDS?: number | null }
  limits: { AFCAT?: number | null; CDS?: number | null }
  availableResources: string[]
  links: Record<string, string>
  source: string
  notes: string
}

function ChapterFields({ subject, row }: { subject: string; row?: AdminChapter }) {
  return <><input type="hidden" name="subject" value={subject} />{row && <><input type="hidden" name="id" value={row.id} /><input type="hidden" name="revision" value={row.revision} /></>}</>
}

function ChapterRow({ row, subject, reasoning, disabled, onEdit }: { row: AdminChapter; subject: string; reasoning: boolean; disabled: boolean; onEdit: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } = useSortable({ id: row.id, disabled })
  const [message, submit, pending] = useActionState(editChapter, "")
  return <div ref={setNodeRef} className="chapter-admin-row" data-dragging={isDragging} data-over={isOver} style={{ transform: CSS.Transform.toString(transform), transition }}>
    <button ref={setActivatorNodeRef} type="button" className="icon-button chapter-grip" disabled={disabled} {...attributes} {...listeners} aria-label={"Reorder " + row.name}><GripVertical size={17} /></button>
    <button type="button" className="chapter-title" onClick={onEdit}>{row.name}</button>
    <small className="chapter-exams">{[row.afcat && "AFCAT", row.cds && "CDS"].filter(Boolean).join(" / ") || "None"}</small>
    <form className="chapter-estimates" action={submit} key={row.revision}>
      <ChapterFields subject={subject} row={row} /><input type="hidden" name="operation" value="estimate" />
      <label className="chapter-estimate-cell"><span>AFCAT</span><input type="number" step="any" min="0" max="100" name="afcat" defaultValue={row.expected.AFCAT ?? ""} disabled={!row.afcat || pending} placeholder="—" aria-label={"Expected AFCAT questions for " + row.name} /></label>
      <label className="chapter-estimate-cell"><span>CDS</span><input type="number" step="any" min="0" max="120" name="cds" defaultValue={row.expected.CDS ?? ""} disabled={reasoning || !row.cds || pending} placeholder="—" aria-label={"Expected CDS questions for " + row.name} /></label>
      <button className="secondary-button compact-control" disabled={pending}>Save</button>
      {message && message !== "Saved." && <small role="status">{message}</small>}
    </form>
    <small className="chapter-resources">{[row.availableResources.includes("YouTube video") && "Lecture", row.availableResources.includes("Notes") && "Notes"].filter(Boolean).join(" · ") || "—"}</small>
    <button className="icon-button" type="button" onClick={onEdit} aria-label={"Edit " + row.name}><Pencil size={15} /></button>
  </div>
}

export function ChapterTable({ subject, revision, rows, reasoning, allocation, conflicts }: { subject: string; revision: number; rows: AdminChapter[]; reasoning: boolean; allocation: number; conflicts: string[] }) {
  const router = useRouter()
  const [optimistic, setOptimistic] = useState<{ ids: string[]; revision: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [editor, setEditor] = useState<AdminChapter | "new" | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [filter, setFilter] = useState("")
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 7 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const active = rows.filter(row => !row.archived)
  const archived = rows.filter(row => row.archived)
  const ordered = optimistic?.revision === revision ? [...active].sort((a, b) => optimistic.ids.indexOf(a.id) - optimistic.ids.indexOf(b.id)) : active
  const searching = Boolean(filter.trim())
  const shown = ordered.filter(row => row.name.toLowerCase().includes(filter.trim().toLowerCase()))
  async function reorder({ active, over }: DragEndEvent) {
    if (busy || searching || !over || active.id === over.id) return
    const ids = ordered.map(row => row.id)
    const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    setBusy(true)
    setOptimistic({ ids: next, revision })
    try {
      const error = await reorderChapters(subject, revision, next)
      setMessage(error || "Chapter order saved.")
      if (error) setOptimistic(null)
      router.refresh()
    } catch {
      setOptimistic(null)
      setMessage("Could not save the chapter order. Try again.")
    } finally {
      setBusy(false)
    }
  }
  function open(row: AdminChapter | "new") {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setEditor(row)
  }
  function close() {
    setEditor(null)
    requestAnimationFrame(() => opener.current?.focus())
  }
  return <section className="catalogue-table">
    <div className="prep-heading"><label className="chapter-search">Find a chapter<input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label><button className="primary-button compact-control" type="button" onClick={() => open("new")}><Plus size={15} /> Add chapter</button></div>
    <p className="catalogue-caption">AFCAT allocation {Number(allocation.toFixed(2))} / 100 questions. Split estimates between chapters that cover the same questions.</p>
    {allocation > 100 && <p role="alert">AFCAT coverage is unavailable. Reduce the allocated chapter estimates to 100 questions or fewer.</p>}
    {conflicts.length > 0 && <p role="alert">Review shared topic totals for {conflicts.join(", ")} under Estimate details.</p>}
    {searching && <small>Clear search to reorder the full list.</small>}
    <div className="chapter-admin-row chapter-column-labels" aria-hidden="true"><span /><span>Chapter</span><span>Exams</span><span>Expected questions <small>AFCAT / CDS</small></span><span>Resources</span><span /></div>
    <DndContext id={"chapters-" + subject} sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
      <SortableContext items={shown.map(row => row.id)} strategy={verticalListSortingStrategy}>
        {shown.map(row => <ChapterRow key={row.id} row={row} subject={subject} reasoning={reasoning} disabled={busy || searching} onEdit={() => open(row)} />)}
      </SortableContext>
    </DndContext>
    {!shown.length && <p>No chapters found.</p>}
    {message && <p role="status">{message}</p>}
    {!!archived.length && <details><summary>Archived chapters ({archived.length})</summary>{archived.map(row => <button className="chapter-title" key={row.id} onClick={() => open(row)}>{row.name}</button>)}</details>}
    <WorkspaceDialog open={editor !== null} title={editor === "new" ? "Add chapter" : editor?.name ?? "Edit chapter"} onOpenChange={value => { if (!value) close() }}>
      {editor && <ChapterEditor subject={subject} row={editor === "new" ? undefined : editor} reasoning={reasoning} onClose={close} />}
    </WorkspaceDialog>
  </section>
}

function ChapterEditor({ row, subject, reasoning, onClose }: { row?: AdminChapter; subject: string; reasoning: boolean; onClose: () => void }) {
  const [message, submit, pending] = useActionState(editChapter, "")
  const [archiveMessage, archive, archiving] = useActionState(editChapter, "")
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => { if (message === "Saved." || archiveMessage === "Saved.") close.current() }, [message, archiveMessage])
  const url = (type: string, label: string) => <label key={type}>{label}<input type="url" name={type} defaultValue={row?.links[type]} placeholder="https://" /></label>
  return <div className="chapter-dialog">
    <form className="prep-form" action={submit}>
      <ChapterFields subject={subject} row={row} />
      <label>Chapter name<input name="name" defaultValue={row?.name} required /></label>
      <fieldset className="chapter-availability"><legend>Applicable examinations</legend>
        <label><input type="checkbox" name="availableAFCAT" defaultChecked={row?.afcat ?? true} /> AFCAT</label>
        <label><input type="checkbox" name="availableCDS" defaultChecked={row?.cds ?? !reasoning} disabled={reasoning} /> CDS {reasoning && "(no written paper)"}</label>
      </fieldset>
      <div className="target-choices">
        <label>Expected AFCAT questions<input type="number" min="0" max="100" step="any" name="afcat" defaultValue={row?.expected.AFCAT ?? ""} /></label>
        <label>Expected CDS questions<input type="number" min="0" max="120" step="any" name="cds" disabled={reasoning} defaultValue={row?.expected.CDS ?? ""} /></label>
      </div>
      {url("YouTube video", "YouTube lecture URL")}
      <details><summary>Additional resources</summary><div className="prep-form">
        {url("Notes", "Google Drive notes URL")}{url("Practice sheet", "Practice sheet URL")}{url("Testbook", "Testbook URL")}{url("Journey Extraordinary", "Journey Extraordinary URL")}{url("Additional lecture", "Additional lecture URL")}
      </div></details>
      <details><summary>Estimate details · {row?.source ? "Source linked" : "Administrator estimate"}</summary>
        <div className="prep-form"><label>Source URL<input name="source" type="url" defaultValue={row?.source} /></label><label>Supporting notes<textarea name="notes" defaultValue={row?.notes} maxLength={1500} /></label>{row && overlapTopic(row.name) && <><p>For {overlapTopic(row.name)}, enter a shared topic total and divide it between the related chapters.</p><div className="target-choices"><label>AFCAT topic total<input type="number" min="0" max="100" step="any" name="limitAFCAT" defaultValue={row.limits.AFCAT ?? ""} /></label><label>CDS topic total<input type="number" min="0" max="120" step="any" name="limitCDS" defaultValue={row.limits.CDS ?? ""} /></label></div></>}</div>
      </details>
      <button className="primary-button compact-control" disabled={pending}>{pending ? "Saving…" : "Save chapter"}</button>
      {message && <p role="status">{message}</p>}
    </form>
    {row && <details><summary>Chapter actions</summary><form action={archive}>
      <ChapterFields subject={subject} row={row} /><input type="hidden" name="operation" value="archive" />
      {!row.archived && <input type="hidden" name="archive" value="yes" />}
      <button className="secondary-button compact-control" disabled={archiving}>{row.archived ? "Restore chapter" : "Archive chapter"}</button>
      {archiveMessage && <p role="status">{archiveMessage}</p>}
    </form></details>}
  </div>
}




