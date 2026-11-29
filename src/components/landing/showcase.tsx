"use client"
import Image from "next/image"
import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowUpRight, CalendarDays, ChartNoAxesCombined, LayoutList, NotebookTabs } from "lucide-react"

const views = [
  { label: "Overview", icon: LayoutList, file: "overview", heading: "Know where you stand", copy: "See the active exam, countdown, subject progress and estimated marks covered." },
  { label: "Daily Planner", icon: NotebookTabs, file: "planner", heading: "Organize today’s work", copy: "Choose a chapter, set its activities and open your learning resources." },
  { label: "Mock Tests", icon: ChartNoAxesCombined, file: "mocks", heading: "Compare your results", copy: "Record external mock scores and see performance over time." },
  { label: "Study History", icon: CalendarDays, file: "calendar", heading: "See what you followed through on", copy: "Review planned targets, actual completions and preparation consistency." },
]

export function ProductShowcase() {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const selected = views[active]
  return <div className="field-product">
    <div className="field-product-copy"><h3>{selected.heading}</h3><p>{selected.copy}</p>
      <div role="group" aria-label="Product views" className="field-view-list">{views.map((view, index) => <button type="button" key={view.label} aria-pressed={active === index} onClick={() => setActive(index)}>
        {active === index && <motion.span className="field-view-selected" layoutId={reduced ? undefined : "product-view"} transition={{ duration: reduced ? 0 : .24 }} />}
        <view.icon size={17} /><span>{view.label}</span><ArrowUpRight size={14} />
      </button>)}</div>
    </div>
    <div className="field-browser"><div><span /><span /><span /><strong>Illustrative preparation data</strong></div>
      <div className="field-product-image"><AnimatePresence mode="wait" initial={false}><motion.div key={selected.file} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: reduced ? 0 : .16 }}>
        <Image src={"/images/product/" + selected.file + ".webp"} alt={"Shourya " + selected.label + " with illustrative preparation data"} width={1440} height={900} sizes="(max-width: 760px) 100vw, 920px" />
      </motion.div></AnimatePresence></div>
    </div>
  </div>
}
