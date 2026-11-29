"use client"

import Image from "next/image"
import { ArrowDown } from "lucide-react"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import { useRef, type ReactNode } from "react"

const beats = [0, .35, .68, 1]

export function FlightSequence({ action }: { action: ReactNode }) {
  const track = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] })
  const x = useTransform(scrollYProgress, beats, ["8vw", "-7vw", "-27vw", "-58vw"])
  const y = useTransform(scrollYProgress, beats, ["-3vh", "7vh", "2vh", "-32vh"])
  const roll = useTransform(scrollYProgress, beats, [-6, 13, -9, -19])
  const scale = useTransform(scrollYProgress, beats, [.9, 1.17, .8, .24])
  const horizon = useTransform(scrollYProgress, beats, ["-1%", "-8%", "-3%", "5%"])
  const horizonScale = useTransform(scrollYProgress, beats, [1.09, 1.22, 1.3, 1.12])
  const opening = useTransform(scrollYProgress, [0, .32, .57], [1, 1, 0])
  const openingVisibility = useTransform(scrollYProgress, value => value > .56 ? "hidden" : "visible")
  const departure = useTransform(scrollYProgress, [.4, .64, 1], [0, 1, 1])
  const departureY = useTransform(scrollYProgress, [.4, .71], [48, 0])
  return <section ref={track} className="flight-track" id="flight-opening" aria-label="The flight sequence">
    <div className="flight-stage">
      <motion.div className="flight-horizon" style={reduced ? undefined : { x: horizon, scale: horizonScale }}>
        <Image src="/images/defence/flight-horizon.webp" alt="" fill priority sizes="100vw" />
      </motion.div>
      <div className="flight-shade" />
      <motion.div className="flight-aircraft" style={reduced ? undefined : { x, y, rotate: roll, scale }}>
        <Image src="/images/defence/flight-aircraft.webp" alt="" fill priority sizes="(max-width: 700px) 100vw, 72vw" />
      </motion.div>
      <motion.div className="flight-opening-copy" style={reduced ? undefined : { opacity: opening, visibility: openingVisibility }}>
        <p className="flight-kicker">AFCAT / CDS preparation</p>
        <h1>Built for<br />the skies.</h1>
        <p>Plan your study, finish daily targets and see how your preparation adds up.</p>
        <div>{action}<a className="flight-scroll" href="#mission">Explore <ArrowDown size={16} /></a></div>
      </motion.div>
      <motion.div className="flight-departure" style={reduced ? undefined : { opacity: departure, y: departureY }}>
        <p className="flight-kicker">The work before takeoff</p>
        <h2>Discipline is<br />{" "}built daily.</h2>
      </motion.div>
    </div>
  </section>
}
export function FlightProductReveal({ children }: { children: ReactNode }) {
  const target = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target, offset: ["start end", "start .33"] })
  const y = useTransform(scrollYProgress, [0, 1], [52, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [.94, 1])
  return <div ref={target}><motion.div className="flight-display" style={reduced ? undefined : { y, scale }}>{children}</motion.div></div>
}
