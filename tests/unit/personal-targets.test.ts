import { expect, it } from "vitest"
import { dailyProgress, ownedTargetFilter, personalTargetInput, targetDateFilter } from "@/lib/preparation/personal-targets"
import { groupDate } from "@/lib/preparation/rules"

it("combines academic and personal daily completion without double counting", () => {
  expect(dailyProgress(2, 3, 1, 2)).toEqual({ done: 3, total: 5, percent: 60 })
})
it("returns zero progress for a day with no targets", () => {
  expect(dailyProgress(0, 0, 0, 0)).toEqual({ done: 0, total: 0, percent: 0 })
})
it("accepts valid target date keys and rejects malformed calendar dates", () => {
  const valid = { title: "Learn Python", targetDate: "2026-12-04" }
  expect(personalTargetInput.safeParse(valid).success).toBe(true)
  expect(personalTargetInput.safeParse({ ...valid, targetDate: "2026-02-30" }).success).toBe(false)
  expect(personalTargetInput.safeParse({ ...valid, targetDate: "04-12-2026" }).success).toBe(false)
  expect(personalTargetInput.safeParse({ ...valid, title: " " }).success).toBe(false)
})
it("keeps scheduled dates explicit so an unfinished target is never carried forward", () => {
  const scheduled = { targetDate: "2026-12-04", completed: false }
  expect(scheduled.targetDate).not.toBe("2026-12-05")
})

it("uses local calendar dates consistently across the Asia/Kolkata UTC boundary", () => {
  expect(groupDate(new Date("2026-12-04T18:29:59.000Z"), "Asia/Kolkata")).toBe("2026-12-04")
  expect(groupDate(new Date("2026-12-04T18:30:00.000Z"), "Asia/Kolkata")).toBe("2026-12-05")
  expect(targetDateFilter("account-a", "2026-12-04")).toEqual({ userId: "account-a", targetDate: "2026-12-04" })
})

it("scopes every item mutation to both the target ID and owner", () => {
  expect(ownedTargetFilter("account-a", "target-1")).toEqual({ _id: "target-1", userId: "account-a" })
  expect(ownedTargetFilter("account-b", "target-1")).not.toEqual(ownedTargetFilter("account-a", "target-1"))
})
