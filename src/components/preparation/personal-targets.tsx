"use client"

import { useState, useTransition, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

export type PersonalTargetView = { _id: string; title: string; description: string; targetDate: string; completed: boolean; completedAt: string | null }

export function PersonalTargets({ initial, day, compact = false }: { initial: PersonalTargetView[]; day: string; compact?: boolean }) {
  const [rows, setRows] = useState(initial)
  const router = useRouter()
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState("")
  async function send(url: string, method: string, body?: unknown) {
    setError("")
    const response = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined })
    if (!response.ok) { const payload = await response.json().catch(() => ({})); setError(payload.error ?? "The change could not be saved."); return null }
    return response.status === 204 ? true : response.json()
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const element = event.currentTarget
    const form = new FormData(element)
    startTransition(async () => {
      const row = await send("/api/personal-targets", "POST", { title: form.get("title"), description: form.get("description"), targetDate: day })
      if (row && row !== true) { setRows(current => [...current, row as PersonalTargetView]); element.reset(); router.refresh() }
    })
  }
  function change(id: string, method: string, body?: unknown) {
    startTransition(async () => {
      const result = await send("/api/personal-targets/" + id, method, body)
      if (result === true) setRows(current => current.filter(row => row._id !== id))
      else if (result) setRows(current => current.flatMap(row => row._id !== id ? [row] : (result as PersonalTargetView).targetDate === day ? [result as PersonalTargetView] : []))
      if (result) router.refresh()
    })
  }
  const completed = rows.filter(row => row.completed).length
  return <section id={compact ? undefined : "personal-targets"} className="surface prep-panel personal-targets" aria-labelledby={compact ? "overview-personal-heading" : "planner-personal-heading"}>
    <div className="prep-heading"><div><h2 id={compact ? "overview-personal-heading" : "planner-personal-heading"}>Personal Targets</h2><p>{completed} completed · {rows.length - completed} pending</p></div>{compact && <Link className="text-link" href="/dashboard/planner#personal-targets">Quick add <span aria-hidden="true">＋</span></Link>}</div>
    <progress max={rows.length || 1} value={completed} aria-label="Personal target completion" />
    {rows.length === 0 && <p className="personal-empty">No personal targets for {day}.</p>}
    <div className="personal-target-list">{rows.map(row => <article className="personal-target-row" data-complete={row.completed} key={row._id}>
      <div className="personal-target-copy"><strong>{row.title}</strong>{row.description && <p>{row.description}</p>}</div>
      <div className="personal-target-actions"><button type="button" className="secondary-button compact-control" disabled={busy} onClick={() => change(row._id, "PATCH", { completed: !row.completed })}>{row.completed ? "Undo" : "Complete"}</button>
        {!compact && <details><summary>Edit</summary><form className="prep-form personal-edit" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); change(row._id, "PATCH", { title: form.get("title"), description: form.get("description"), targetDate: form.get("targetDate") }) }}>
          <label>Title<input name="title" defaultValue={row.title} maxLength={150} required /></label><label>Description<textarea name="description" defaultValue={row.description} maxLength={2000} /></label><label>Target date<input name="targetDate" type="date" defaultValue={row.targetDate} required /></label><button className="secondary-button" disabled={busy}>Save</button>
        </form><button type="button" className="personal-delete" disabled={busy} onClick={() => { if (window.confirm("Delete this personal target?")) change(row._id, "DELETE") }}>Delete target</button></details>}
      </div>
    </article>)}</div>
    {!compact && <form className="prep-form personal-add" onSubmit={create}><label>New personal target<input name="title" placeholder="What would you like to do?" maxLength={150} required /></label><label>Description (optional)<input name="description" maxLength={2000} /></label><button className="primary-button compact-control" disabled={busy}>Add target</button></form>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>
}
