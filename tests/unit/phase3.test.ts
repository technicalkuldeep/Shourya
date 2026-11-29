import { describe, expect, it } from "vitest"
import { activityBreakdown, calendarDays, mockResult, ratio, weightedAccuracy } from "@/lib/preparation/performance"
import { groupDate } from "@/lib/preparation/rules"
const exam = "a".repeat(24)
const test = { exam, variant: "", subject: "", chapters: [], type: "Full-length", provider: "Testbook", customProvider: "", title: "Sample", day: "2026-11-30", attempted: 8, obtained: -2, maximum: 10, url: "", remarks: "" }

describe("mock performance", () => {
  it("preserves negative external scores and ignores missing accuracy", () => {
    expect(mockResult.parse(test).obtained).toBe(-2)
    expect(ratio(undefined, 8)).toBeNull()
    expect(ratio(null, 8)).toBeNull()
    expect(ratio(0, 0)).toBeNull()
    expect(weightedAccuracy([{ correct: 2, attempted: 2 }, { correct: 4, attempted: 8 }, { attempted: 100 }])).toBe(60)
  })
  it("validates score and count consistency and rejects credentials in URLs", () => {
    for (const fields of [{ maximum: 0 }, { obtained: 11 }, { correct: 9 }, { total: 7 }, { url: "https://u:p@example.com/" }, { url: "javascript:alert(1)" }]) {
      expect(mockResult.safeParse({ ...test, ...fields }).success).toBe(false)
    }
  })
})

describe("study history", () => {
  it("supports local day boundaries and variable month lengths", () => {
    expect(calendarDays("2028-02")).toHaveLength(29)
    expect(groupDate(new Date("2026-11-29T20:00:00Z"), "Asia/Kolkata")).toBe("2026-11-30")
  })
  it("counts completion once per applicable checklist activity", () => {
    const activity = { key: "lecture", name: "Lecture", type: "binary" as const, weight: 1, enabled: true, optional: false, description: "", target: 1 }
    expect(activityBreakdown([
      { subject: "math", activities: [activity], values: { lecture: 20 } },
      { subject: "math", activities: [{ ...activity, enabled: false }], values: {} },
      { subject: "math", activities: [activity], values: {} },
    ])).toMatchObject([{ key: "lecture", done: 1, total: 2 }])
  })
})

