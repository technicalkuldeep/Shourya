"use client"
import { useEffect, useState } from "react"

export function TimerClock({ since, elapsed, goal }: { since: number; elapsed: number; goal: number }) {
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!since) return
    const tick = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(tick)
  }, [since])
  const seconds = Math.floor((elapsed + (since && now ? Math.max(0, now - since) : 0)) / 1000)
  return <>
    <output className="prep-clock" aria-label="Elapsed study time" aria-live="off">{[Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(value => String(value).padStart(2, "0")).join(":")}</output>
    {goal > 0 && <p role="status">{seconds >= goal * 60 ? "Focus goal reached." : goal + " min focus goal"}</p>}
  </>
}
