"use client"
import { startTransition, useActionState, useOptimistic } from "react"
import { targetAction } from "@/app/dashboard/target-actions"

export function TargetCompletion({ id, done }: { id: string; done: boolean }) {
  const [checked, setChecked] = useOptimistic(done)
  const [message, submit, pending] = useActionState(targetAction, "")
  return <div>
    <label className="target-toggle"><input type="checkbox" checked={checked} disabled={pending} onChange={event => {
      const complete = event.target.checked
      const form = new FormData()
      form.set("operation", complete ? "done" : "undo")
      form.set("id", id)
      startTransition(() => { setChecked(complete); submit(form) })
    }} />{checked ? "Completed" : "Mark complete"}</label>
    {message && <small role="status">{message}</small>}
  </div>
}
