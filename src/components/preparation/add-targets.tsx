"use client"
import { useActionState, useRef, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { Calculator, Brain, Globe2, BookOpen } from "lucide-react"
import { targetAction } from "@/app/dashboard/target-actions"
import { timing } from "@/components/motion/tokens"
import type { Activity } from "@/lib/preparation/rules"

type Subject = { id: string; name: string }
type Chapter = Subject & { subject: string; aliases: string; activities: Activity[]; percent: number; hasResources: boolean }

export function AddTargets({ subjects, chapters, today, initial }: { subjects: Subject[]; chapters: Chapter[]; today: string; initial?: string }) {
  const reduceMotion = useReducedMotion()
  const preset = chapters.find(row => row.id === initial)
  const [subject, setSubject] = useState(preset?.subject ?? subjects[0]?.id ?? "")
  const [chapter, setChapter] = useState(preset?.id ?? "")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<string[]>([])
  const [day, setDay] = useState(today)
  const [repeat, setRepeat] = useState(false)
  const repeatRequest = useRef("")
  const [message, submit, pending] = useActionState(async (previous: string, form: FormData) => {
    if (repeat) {
      repeatRequest.current ||= crypto.randomUUID().replaceAll("-", "").slice(0, 24)
      form.set("requestId", repeatRequest.current)
    }
    const result = await targetAction(previous, form)
    if (result === "Saved.") {
      setSelected([])
      setRepeat(false)
      repeatRequest.current = ""
      return "Targets saved."
    }
    return result
  }, "")
  const current = chapters.find(row => row.id === chapter)
  const options = chapters.filter(row => row.subject === subject && (!query || (row.name + " " + row.aliases).toLowerCase().includes(query.trim().toLowerCase()) || row.id === chapter))
  return <form action={submit} className="target-builder" id="add-targets">
    <input type="hidden" name="operation" value="add" /><input type="hidden" name="day" value={day} />
    <fieldset disabled={pending} className="target-fields">
      <legend>Choose a subject</legend>
      <div className="segment-strip target-subjects">{subjects.map(row => {
        const Icon = ({ Mathematics: Calculator, Reasoning: Brain, "General Knowledge": Globe2, English: BookOpen })[row.name] ?? BookOpen
        return <button key={row.id} type="button" aria-pressed={row.id === subject} onClick={() => {
          if (row.id === subject) return
          setSubject(row.id); setChapter(""); setQuery(""); setSelected([])
        }}>{row.id === subject && <motion.span className="segment-active" layoutId={reduceMotion ? undefined : "planner-subject"} transition={{ duration: timing.tabs }} />}<Icon size={16} /><span>{row.name}</span></button>
      })}</div>
      {!subjects.length && <p>No subjects are available for this examination.</p>}
      {subject && <div className="target-picker">
        <input type="hidden" name="chapter" value={chapter} />
        <label>Find a chapter<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="target-picker-list" aria-label="Chapters">
          {options.map(row => <button key={row.id} type="button" aria-pressed={chapter === row.id} onClick={() => { setChapter(row.id); setSelected([]) }}><span>{row.name}</span><small>{row.percent}%{row.hasResources && " · Resources"}</small></button>)}
          {!options.length && <p>No matching chapters.</p>}
        </div>
      </div>}
      {current && <fieldset className="target-checklist"><legend>Choose activities</legend>
        {current.activities.filter(item => item.enabled).map(item => <label key={item.key}><input name="activity" value={item.key} type="checkbox" checked={selected.includes(item.key)} onChange={event => setSelected(event.target.checked ? [...selected, item.key] : selected.filter(key => key !== item.key))} />{item.name}</label>)}
      </fieldset>}
      {current && <details><summary>Date and repeat options</summary><div className="target-choices"><label>Target date<input type="date" value={day} onChange={event => setDay(event.target.value)} required /></label><label><input type="checkbox" name="repeat" value="yes" checked={repeat} onChange={event => setRepeat(event.target.checked)} /> Add another session</label></div></details>}
      <button className="primary-button" disabled={!selected.length || pending}>{pending ? "Saving…" : day === today ? "Add to today's targets" : "Add targets"}</button>
    </fieldset>
    {message && <p role="status" className="prep-feedback">{message}</p>}
  </form>
}




