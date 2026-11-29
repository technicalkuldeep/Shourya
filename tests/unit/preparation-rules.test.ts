import { describe, expect, it } from "vitest"
import { groupDate, importRows, mean, normalizeResource, practiceInput, progress, shiftDate, streaks, type Activity } from "../../src/lib/preparation/rules"

const first: Activity = { key: "first", name: "Watch", description: "", type: "binary", weight: 25, target: 1, optional: false, enabled: true }
const second: Activity = { ...first, key: "second", name: "Questions", type: "questions", weight: 75, target: 20 }
describe("preparation rules", () => {
  it("weights partial progress and clamps overcompletion", () => {
    expect(progress([first, second], { first: 1, second: 10 })).toBe(62)
    expect(progress([first, second], { first: 1, second: 100 })).toBe(100)
  })
  it("excludes disabled and unselected optional work", () => {
    expect(progress([first, { ...second, optional: true }], { first: 1 })).toBe(100)
    expect(progress([first, { ...second, optional: true }], { first: 1, second: 0 })).toBe(25)
    expect(progress([{ ...first, enabled: false }], { first: 1 })).toBe(0)
    expect(mean([])).toBe(0)
  })
  it("compares local study days across midnight and DST", () => {
    const timestamp = new Date("2026-03-09T03:30:00Z")
    expect(groupDate(timestamp, "America/New_York")).toBe("2026-03-08")
    expect(groupDate(timestamp, "Asia/Kolkata")).toBe("2026-03-09")
    expect(shiftDate("2026-03-08", 1)).toBe("2026-03-09")
  })
  it("keeps yesterday’s streak alive and ignores future records", () => {
    expect(streaks(["2026-02-01","2026-02-01","2026-02-02","2026-02-03","2026-02-07","2026-02-08","2026-02-12"], "2026-02-09")).toEqual({ current: 2, best: 3 })
  })
  it("previews duplicate imports without changing their order", () => {
    expect(importRows("  A  lesson  \r\nB\n a lesson \n")).toEqual([
      {name: "A lesson", duplicate: false, valid: true}, {name: "B", duplicate: false, valid: true}, {name: "a lesson", duplicate: true, valid: true},
    ])
  })
  it.each(["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/live/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"])("normalizes %s", url => {
    expect(normalizeResource(url)).toMatchObject({ video: "dQw4w9WgXcQ" })
  })
  it("validates playlist links and rejects unsafe protocols and embedded credentials", () => {
    expect(normalizeResource("https://www.youtube.com/playlist?list=PLabcdefgh")).toMatchObject({ list: "PLabcdefgh" })
    expect(() => normalizeResource("javascript:alert(1)")).toThrow()
    expect(() => normalizeResource("https://password@example.com")).toThrow()
  })
  it("validates practice counts including zero attempts", () => {
    expect(practiceInput.safeParse({ attempted: 10, correct: 7, incorrect: 3, unattempted: 1 }).success).toBe(true)
    expect(practiceInput.safeParse({ attempted: 0, correct: 0, incorrect: 0, unattempted: 0 }).success).toBe(true)
    expect(practiceInput.safeParse({ attempted: 10, correct: 7, incorrect: 7, unattempted: 0 }).success).toBe(false)
  })
})
