"use client"
import { motion, useReducedMotion } from "motion/react"
import { editorialEase } from "@/components/motion/tokens"

export function LandingEntrance({ children, viewport = false, className }: { children: React.ReactNode; viewport?: boolean; className?: string }) {
  const reduced = useReducedMotion()
  const show = { opacity: 1, y: 0 }
  return <motion.div className={viewport ? "landing-reveal " + (className ?? "") : className} initial={viewport ? { opacity: 0.78, y: 12 } : false}
    {...(viewport ? { whileInView: show, viewport: { once: true, amount: 0.15 } } : { animate: show })}
    transition={{ duration: reduced ? 0 : 0.65, ease: editorialEase }}>{children}</motion.div>
}


