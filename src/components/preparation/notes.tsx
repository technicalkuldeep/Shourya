"use client"
import { useActionState, useRef, useState } from "react"
import { preparationAction } from "@/app/dashboard/preparation-actions"

export function ChapterNotes({ chapter, text }: { chapter: string; text: string }) {
  const [message, submit, pending] = useActionState(preparationAction, "")
  const [value, setValue] = useState(text)
  const form = useRef<HTMLFormElement>(null)
  const submitted = useRef(text)
  return <form ref={form} className="prep-form" action={submit} onSubmit={() => { submitted.current = value }}>
    <fieldset>
      <input name="operation" type="hidden" value="note" /><input name="chapter" type="hidden" value={chapter} />
      <label>Chapter notes<textarea name="notes" rows={10} maxLength={12000} value={value}
        onChange={event => setValue(event.target.value)}
        onBlur={event => {
          if (!pending && (value !== submitted.current || message && message !== "Saved.") && !event.currentTarget.form?.contains(event.relatedTarget)) form.current?.requestSubmit()
        }} /></label>
      <button className="primary-button" disabled={pending}>{pending ? "Saving…" : "Save notes"}</button>
    </fieldset>
    <p role="status">{pending ? "Saving…" : message || "Notes save when you leave the editor."}</p>
  </form>
}
