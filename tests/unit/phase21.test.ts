import { describe, expect, it } from "vitest"
import config from "@/config/phase21.json"
import { activityResource, countdown, effectiveProgress, inheritedResources, normalizedWeights } from "@/lib/preparation/phase21"
import { groupDate, type Activity } from "@/lib/preparation/rules"

describe("target-first preparation rules", () => {
  it("compares local calendar days, including exam day and unannounced sessions", () => {
    const today = groupDate(new Date("2026-11-28T20:00:00Z"), "Asia/Kolkata")
    expect(today).toBe("2026-11-29")
    expect(["2027-01-31", "2027-04-11", "2027-09-19"].map(date => countdown(today, date))).toEqual(["63 days left", "133 days left", "294 days left"])
    expect(countdown("2027-01-31", "2027-01-31")).toBe("Exam day")
    expect(countdown("2027-02-01", "2027-01-31")).toBe("Exam concluded")
    expect(countdown(today, "")).toBe("To be announced")
  })

  it("inherits exact links across all Reasoning chapters and lists local links first", () => {
    const rows = config.reasoningLinks.map(([id, resourceType, name, url]) => ({ id, name, chapter: "", data: { subject: "reasoning", resourceType, url } }))
    for (const chapter of config.subjects[1].chapters) {
      for (const [activity, name] of config.activities.slice(0, 3)) {
        const [type] = activityResource(activity, name)
        const links = inheritedResources(rows, chapter, "reasoning", type)
        expect(links).toHaveLength(1)
        expect(links[0].data.url).toBe(config.reasoningLinks[activity === "lecture" ? 0 : 1][3])
      }
    }
    const local = { ...rows[0], id: "chapter-lecture", chapter: "Blood Relation", data: { ...rows[0].data, url: "https://example.test/lesson" } }
    expect(inheritedResources([local, ...rows], local.chapter, "reasoning", "YouTube video").map(row => row.id)).toEqual([local.id, "lecture"])
    expect(inheritedResources([local, ...rows], "Calendar", "reasoning", "YouTube video").map(row => row.id)).toEqual(["lecture"])
  })

  it("keeps manual completion when a target contribution is removed", () => {
    const items = ["lecture", "notes"].map(key => ({ key, name: key, description: "", type: "binary", weight: 1, target: 1, enabled: true, optional: false }) satisfies Activity)
    expect(effectiveProgress(items, { lecture: 1 }, new Set(["lecture", "notes"])).percent).toBe(100)
    expect(effectiveProgress(items, { lecture: 1 }, new Set()).percent).toBe(50)
    expect(effectiveProgress(items, {}, new Set(["notes", "notes"])).percent).toBe(50)
  })

  it("normalizes weights over the applicable subjects and falls back to equal weights", () => {
    expect(normalizedWeights(["gk", "english"], { maths: { weight: 90 }, gk: { weight: 3 } })).toEqual([0.75, 0.25])
    expect(normalizedWeights(["gk", "english"], { gk: { weight: 0 }, english: { weight: 0 } })).toEqual([0.5, 0.5])
  })
})
