"use client"

import { useRef, useState } from "react"
import { ChevronLeft, ChevronRight, MoveUpRight } from "lucide-react"
import { LayoutGroup, motion, useReducedMotion } from "motion/react"
import { ChapterArtwork, type Subject, type Illustration } from "@/components/chapters/artwork"
import { WorkspaceDialog } from "@/components/ui/dialog"
import { layoutSpring } from "@/components/motion/tokens"

export type Objective = { name: string; subject: Subject; activity: string; progress: number; illustration?: Illustration }

export function Objectives({ items }: { items: Objective[] }) {
  const track = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [selected, setSelected] = useState<Objective | null>(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const reduced = useReducedMotion()

  function syncEdges() {
    const element = track.current
    if (element) setEdges({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 })
  }

  function move(direction: number) {
    const element = track.current
    const card = element?.firstElementChild
    if (element && card) element.scrollBy({ left: direction * (card.clientWidth + 14), behavior: reduced ? "instant" : "smooth" })
  }

  return <section className="objectives-section" aria-labelledby="objectives-title">
    <div className="editorial-head">
      <div><h2 id="objectives-title">Today’s objectives</h2><p>{items.length} illustrative study activities</p></div>
      <div className="carousel-controls">
        <button type="button" aria-label="Previous objectives" disabled={edges.start} onClick={() => move(-1)}><ChevronLeft size={18} /></button>
        <button type="button" aria-label="Next objectives" disabled={edges.end} onClick={() => move(1)}><ChevronRight size={18} /></button>
      </div>
    </div>
    <LayoutGroup>
      <div className="objective-track" ref={track} onScroll={syncEdges}>
        {items.map(item => <motion.button
          type="button" key={item.name} className="objective-tile"
          whileHover={reduced ? undefined : { y: -3 }} whileTap={reduced ? undefined : { scale: .985 }}
          transition={layoutSpring}
          onClick={event => { trigger.current = event.currentTarget; setSelected(item) }}
        >
          <motion.div className="tile-visual" layoutId={reduced ? undefined : "art-" + item.name} transition={layoutSpring}>
            <ChapterArtwork subject={item.subject} illustration={item.illustration} />
          </motion.div>
          <span className="tile-open" aria-hidden="true"><MoveUpRight size={15} /></span>
          <div className="tile-copy">
            <span className="tile-subject">{item.subject}</span>
            <strong>{item.name}</strong>
            <span className="tile-activity">{item.activity}</span>
            <span className="tile-progress"><progress max={100} value={item.progress} aria-label={item.name + " progress"} /><span>{item.progress}%</span></span>
          </div>
        </motion.button>)}
      </div>
      <WorkspaceDialog open={Boolean(selected)} onOpenChange={open => {
        if (!open) { setSelected(null); requestAnimationFrame(() => trigger.current?.focus()) }
      }} title={selected?.name ?? "Objective details"}>
        {selected && <div className="objective-detail">
          <motion.div className="tile-visual" layoutId={reduced ? undefined : "art-" + selected.name} transition={layoutSpring}>
            <ChapterArtwork subject={selected.subject} illustration={selected.illustration} />
          </motion.div>
          <p className="tile-subject">{selected.subject} · {selected.activity}</p>
          <div className="tile-progress"><progress max={100} value={selected.progress} aria-label="Illustrative progress" /><span>{selected.progress}%</span></div>
          <p className="detail-note">This objective illustrates how a study activity will appear in your planner.</p>
        </div>}
      </WorkspaceDialog>
    </LayoutGroup>
  </section>
}
