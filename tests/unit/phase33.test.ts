import { describe, expect, it } from "vitest"
import { applicationEntry, applicationEntryPatch, applicationInput, validApplicationMarks } from "@/lib/applications/rules"
import { createVault, decryptCredential, encryptCredential, unlockVault } from "@/lib/applications/vault-crypto"
import { credentialEnvelope, vaultConfiguration } from "@/lib/applications/vault-format"

const basics = { name: "Fictional intake", category: "Government Job" }

describe("multi-user application fields", () => {
  it("keeps legacy marks, classification and tentative month when related inputs are absent", () => {
    const legacy = applicationInput.parse({
      ...basics, role: "Fictional role", dateMode: "Tentative month", examMonth: "2027-01",
      attempted: 42, score: -1.5, maxScore: 25, result: "Withdrawn",
    })
    const entry = applicationEntry.parse({ ...basics, examStatus: "Not Applicable" })
    const patch = applicationEntryPatch(entry, legacy)
    for (const field of ["attempted", "score", "maxScore", "result", "examDate", "examMonth", "ssbMonth"]) {
      expect(patch).not.toHaveProperty(field)
    }
    expect({ ...legacy, ...patch }).toMatchObject({ attempted: 42, score: -1.5, result: "Withdrawn", examMonth: "2027-01", examStatus: "Not Applicable" })
  })

  it("accepts optional and negative score fields and rejects marks above the total", () => {
    const entry = applicationEntry.parse({ ...basics, examStatus: "Completed", totalMarks: "300", marksAttempted: "240", score: "178" })
    expect(validApplicationMarks(entry)).toBe(true)
    expect(applicationEntryPatch(entry)).toMatchObject({ maxScore: 300, marksAttempted: 240, score: 178 })
    expect(validApplicationMarks({ ...entry, score: -3 })).toBe(true)
    expect(validApplicationMarks({ ...entry, score: 301 })).toBe(false)
    expect(validApplicationMarks({ ...entry, marksAttempted: 301 })).toBe(false)
    expect(validApplicationMarks(applicationEntry.parse(basics))).toBe(true)
  })
})

describe("browser-compatible credential cryptography", () => {
  it("authenticates independent vault, record and owner contexts and never repeats test nonces", async () => {
    const phrase = "fictional test-only vault phrase"
    const value = { login: "fictional-id", password: "fictional-test-password" }
    const a = await createVault(phrase, "account-a")
    const b = await createVault(phrase, "account-b")
    expect(vaultConfiguration.safeParse(a.config).success).toBe(true)
    expect(a.config.salt).not.toBe(b.config.salt)
    expect(a.key.extractable).toBe(false)
    const first = await encryptCredential(a.key, "account-a", "record-a", value)
    const next = await encryptCredential(a.key, "account-a", "record-a", value)
    expect(first.iv).not.toBe(next.iv)
    expect(first.iv).not.toBe(a.config.verifier.iv)
    expect(JSON.stringify(first)).not.toContain(value.password)
    expect(credentialEnvelope.safeParse({ ...first, password: value.password }).success).toBe(false)
    await expect(unlockVault("wrong test-only passphrase", "account-a", a.config)).rejects.toThrow()
    const reopened = await unlockVault(phrase, "account-a", a.config)
    await expect(decryptCredential(reopened, "account-a", "record-a", first)).resolves.toEqual(value)
    await expect(decryptCredential(b.key, "account-a", "record-a", first)).rejects.toThrow()
    await expect(decryptCredential(reopened, "account-b", "record-a", first)).rejects.toThrow()
    await expect(decryptCredential(reopened, "account-a", "record-b", first)).rejects.toThrow()
    await expect(decryptCredential(reopened, "account-a", "record-a", { ...first, ciphertext: (first.ciphertext[0] === "A" ? "B" : "A") + first.ciphertext.slice(1) })).rejects.toThrow()
  })
})
