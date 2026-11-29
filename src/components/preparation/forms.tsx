"use client"
import { useActionState, useState } from "react"
import { importRows } from "@/lib/preparation/rules"

export function SaveForm({ action, children, label = "Save", className = "prep-form" }: {
  action: (previous: string, form: FormData) => Promise<string>; children: React.ReactNode; label?: string; className?: string
}) {
  const [message, submit, pending] = useActionState(action, "")
  return <form className={className} action={submit}>
    <fieldset disabled={pending}>{children}<button className="primary-button">{pending ? "Saving…" : label}</button></fieldset>
    {message && <p className="prep-feedback" role="status">{message}</p>}
  </form>
}

export function ImportPreview() {
  const [value, update] = useState("")
  const rows = importRows(value)
  return <div className="import-preview">
    <label>Chapter names, one per line<textarea name="rows" rows={8} maxLength={20000} value={value} onChange={event => update(event.target.value)} required /></label>
    {!!rows.length && <details open><summary>{rows.length} rows · {rows.filter(row => row.duplicate).length} repeated names</summary>
      <ol>{rows.slice(0, 100).map((row, index) => <li key={index}>{row.name}{!row.valid ? " · Too long" : row.duplicate ? " · Skip duplicate" : ""}</li>)}</ol>
    </details>}
  </div>
}
