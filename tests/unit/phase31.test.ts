import { describe, expect, it } from "vitest"
import { matchesPrivateOwner, privateOwnerEmail } from "@/lib/applications/identity"
import { applicationInput, csvCell, isUpcoming } from "@/lib/applications/rules"

const form = { name: "Fixture exam", role: "Fixture analyst", category: "Defence" }
describe("private applications", () => {
  it("requires the pinned stable administrator with the trusted Google identity", () => {
    const binding = { enabled: true, id: "a".repeat(24), email: privateOwnerEmail }
    const owner = { id: binding.id, email: privateOwnerEmail, googleId: "google-trusted", authMethod: "google", role: "ADMIN" }
    expect(matchesPrivateOwner(owner, binding)).toBe(true)
    expect(matchesPrivateOwner({ ...owner, id: "b".repeat(24) }, binding)).toBe(false)
    expect(matchesPrivateOwner({ ...owner, authMethod: "password" }, binding)).toBe(false)
    expect(matchesPrivateOwner({ ...owner, googleId: "local:other" }, binding)).toBe(false)
    expect(matchesPrivateOwner(owner, { ...binding, enabled: false })).toBe(false)
  })
  it("preserves optional precision, zero fees, negative scores and conditional SSB month", () => {
    expect(applicationInput.parse(form)).toMatchObject({ fees: null, score: null, status: "Live" })
    expect(applicationInput.parse({ ...form, category: "Government Job", ssbMonth: "2027-07", fees: 0, score: -2.5 })).toMatchObject({ ssbMonth: "", fees: 0, score: -2.5 })
    const row = applicationInput.parse({ ...form, dateMode: "Tentative month", examMonth: "2027-02", ssbMonth: "2027-07", fees: 12.59 })
    expect(row.ssbMonth).toBe("2027-07")
    expect(isUpcoming(row, "2027-02-18")).toBe(true)
    expect(isUpcoming(row, "2027-03-01")).toBe(false)
  })
  it("rejects invalid URLs and marks, and strips credential-shaped fields", () => {
    for (const extra of [{ fees: -1 }, { fees: 1.004 }, { score: 11, maxScore: 10 }, { portal: "javascript:alert(1)" }, { documents: "https://drive.google.com.evil.test" }, { dateMode: "Exact date" }]) expect(applicationInput.safeParse({ ...form, ...extra }).success).toBe(false)
    expect(applicationInput.parse({ ...form, loginId: "secret", password: "secret" })).not.toHaveProperty("password")
  })
  it("neutralizes spreadsheet formulas and escapes cells", () => {
    expect(csvCell(" =1+2")).toBe('"\' =1+2"')
    expect(csvCell('foo,"bar"')).toBe('"foo,""bar"""')
    expect(csvCell(-3)).toBe('"-3"')
  })
})
