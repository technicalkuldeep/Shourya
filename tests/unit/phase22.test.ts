import { describe, expect, it } from "vitest"
import { coverage, estimate, examAvailable, targetStreak } from "@/lib/preparation/phase22"

describe("Phase 2.2 examination preparation", () => {
  it("defaults shared subjects to both exams and honors a deliberate exclusion", () => {
    expect(examAvailable("Mathematics", "CDS")).toBe(true)
    expect(examAvailable("Reasoning", "CDS")).toBe(false)
    expect(examAvailable("Reasoning", "AFCAT")).toBe(true)
    expect(examAvailable("English", "CDS", undefined, false)).toBe(false)
    expect(examAvailable("English", "CDS", true, false)).toBe(true)
  })

  it("preserves unknown, zero and fractional estimates", () => {
    expect(estimate("")).toBeNull()
    expect(estimate("0")).toBe(0)
    expect(estimate("1.5")).toBe(1.5)
    expect(() => estimate("-1")).toThrow()
    expect(() => estimate("Infinity")).toThrow()
  })

  it("counts completed chapters and allocated portions only", () => {
    const rows = [{ expected: 3, percent: 100 }, { expected: 1.5, percent: 60 }, { expected: 1.5, percent: 100 }, { expected: null, percent: 100 }, { expected: 0, percent: 100 }]
    expect(coverage(rows, "AFCAT")).toMatchObject({ covered: 13.5, total: 18, unknown: 1, configured: 4 })
    expect(coverage(rows, "CDS").covered).toBe(4.5)
    expect(coverage([{ expected: 3, percent: 99 }], "AFCAT").covered).toBe(0)
  })

  it("requires one shared allocation for overlapping chapters", () => {
    const overlap = [{ name: "TSD 1", expected: 3, percent: 100 }, { name: "TSD 2", expected: 3, percent: 100 }]
    expect(coverage(overlap, "AFCAT").conflicts).toEqual(["Time, Speed and Distance"])
    expect(coverage([{ ...overlap[0], limit: 3 }, overlap[1]], "AFCAT").covered).toBeNull()
    expect(coverage([{ ...overlap[0], expected: 1.5, limit: 3 }, { ...overlap[1], expected: 1.5 }], "AFCAT").covered).toBe(9)
  })

  it("suppresses invalid AFCAT coverage", () => {
    expect(coverage([{ expected: 75, percent: 100 }, { expected: 26, percent: 100 }], "AFCAT")).toMatchObject({ valid: false, covered: null })
    expect(coverage([{ expected: 100, percent: 100 }], "AFCAT").covered).toBe(300)
  })

  it("keeps yesterday's streak through an unfinished today and skips empty days", () => {
    const rows = [
      { day: "2026-11-23", done: 1, total: 1 },
      { day: "2026-11-24", done: 0, total: 0 },
      { day: "2026-11-27", done: 2, total: 2 },
      { day: "2026-11-28", done: 1, total: 1 },
      { day: "2026-11-29", done: 0, total: 1 },
    ]
    expect(targetStreak(rows, "2026-11-29")).toEqual({ current: 2, longest: 2, successful: 3 })
    expect(targetStreak(rows, "2026-11-30")).toMatchObject({ current: 0, longest: 2 })
  })
})

