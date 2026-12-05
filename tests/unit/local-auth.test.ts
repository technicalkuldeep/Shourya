import { beforeEach, describe, expect, it, vi } from "vitest"
import { accountCredentialInput, registrationInput, resetInput, usernameInput } from "../../src/lib/auth/inputs"
import { authDigest, dailyAllowance, openChallenge, randomCode } from "../../src/lib/auth/challenge"
import { hashPassword, verifyPassword } from "../../src/lib/auth/password"
import { EmailDeliveryError } from "../../src/lib/auth/email"

const m = vi.hoisted(() => ({
  userFind: vi.fn(), loginAccounts: vi.fn(), userCreate: vi.fn(), userFinish: vi.fn(), userUpdate: vi.fn(),
  write: vi.fn(), find: vi.fn(), consume: vi.fn(), available: vi.fn(), send: vi.fn(),
  limit: vi.fn(), cooldown: vi.fn(), connect: vi.fn(), after: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({ after: m.after }))
vi.mock("@/lib/env", () => ({ env: () => ({ ADMIN_EMAIL: "admin@example.test", AUTH_URL: "https://example.test" }) }))
vi.mock("@/lib/database/connect", () => ({ connectDatabase: m.connect }))
vi.mock("@/models/user", () => ({ User: {
  init: vi.fn(), findOne: m.userFind, find: m.loginAccounts, create: m.userCreate, findOneAndUpdate: m.userFinish, updateOne: m.userUpdate,
} }))
vi.mock("@/models/email-auth", () => ({ EmailChallenge: { init: vi.fn(), updateOne: m.write, findOne: m.find, findOneAndUpdate: m.consume } }))
vi.mock("@/lib/auth/email", () => ({
  emailConfiguration: m.available,
  brevoDelivery: () => ({ send: m.send }),
  EmailDeliveryError: class EmailDeliveryError extends Error {
    category: string
    status?: number
    constructor(category: string, status?: number) { super("Email delivery unavailable"); this.category = category; this.status = status }
  },
}))
vi.mock("../../src/services/auth-rate", () => ({ takeLimit: m.limit, takeCooldown: m.cooldown, requestAddress: () => "127.0.0.1" }))

import { authorizeOtp, authorizePassword, requestEmailChallenge, resetPassword, verifyPasswordRecoveryCode, verifyRegistration } from "../../src/services/local-auth"

const secret = "test-only-hashing-secret"
const id = "227e6703-7c3b-43f8-90f4-59746fb88a72"
const account = { _id: "507f1f77bcf86cd799439011", email: "learner@example.test", name: "Learner", authMethod: "password", role: "USER", emailVerifiedAt: new Date(), sessionVersion: 2 }
const password = "a long practice passphrase"
const registration = { name: "Learner", email: account.email, username: "learner", password, confirmation: password }
const request = new Request("https://example.test")

function query(value: unknown) {
  return { lean: async () => value, select: () => ({ lean: async () => value }) }
}

function loginQuery(...accounts: unknown[]) {
  return { select: () => ({ limit: () => ({ lean: async () => accounts }) }) }
}

beforeEach(() => {
  vi.resetAllMocks()
  m.available.mockReturnValue({ EMAIL_OTP_SECRET: secret, EMAIL_DAILY_LIMIT: 250 })
  m.userFind.mockReturnValue(query(null))
  m.loginAccounts.mockReturnValue(loginQuery())
  m.consume.mockReturnValue(query(null))
  m.write.mockResolvedValue({ modifiedCount: 1 })
  m.limit.mockResolvedValue(true)
  m.cooldown.mockResolvedValue(true)
  m.after.mockImplementation(() => {})
})

describe("credential inputs", () => {
  it("normalizes username and email without altering a password", () => {
    expect(usernameInput.parse("  LEARNER.01  ")).toBe("learner.01")
    expect(registrationInput.parse({ ...registration, email: " LEARNER@EXAMPLE.TEST ", password: password + " ", confirmation: password + " " }))
      .toMatchObject({ email: account.email, password: password + " " })
    expect(registrationInput.safeParse({ ...registration, username: "learner@site" }).success).toBe(false)
  })

  it("enforces length, confirmation and broad passphrase support", () => {
    expect(registrationInput.safeParse({ ...registration, password: "123456", confirmation: "123456" }).success).toBe(true)
    expect(registrationInput.safeParse({ ...registration, password: "12345", confirmation: "12345" }).success).toBe(false)
    expect(accountCredentialInput.safeParse({ username: "learner", password: "123456", confirmation: "123456" }).success).toBe(true)
    expect(resetInput.safeParse({ challenge: id, proof: "a".repeat(64), password: "123456", confirmation: "123456" }).success).toBe(true)
    expect(resetInput.safeParse({ challenge: id, proof: "a".repeat(64), password: "123456", confirmation: "123456" }).success).toBe(true)
    expect(resetInput.safeParse({ challenge: id, proof: "a".repeat(64), password: "12345", confirmation: "12345" }).success).toBe(false)
    expect(registrationInput.safeParse({ ...registration, password: "é".repeat(64), confirmation: "é".repeat(64) }).success).toBe(true)
    expect(registrationInput.safeParse({ ...registration, confirmation: password + "wrong" }).success).toBe(false)
  })

  it("uses salted Argon2id with the pinned work parameters", async () => {
    const first = await hashPassword(password)
    const second = await hashPassword(password)
    expect(first).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/)
    expect(first).not.toBe(second)
    await expect(verifyPassword(password, first)).resolves.toBe(true)
    await expect(verifyPassword("incorrect", first)).resolves.toBe(false)
    await expect(verifyPassword(password, "invalid")).resolves.toBe(false)
  })
})

describe("account creation and credentials", () => {
  it("does not store registrations before the email challenge is consumed", async () => {
    const result = await requestEmailChallenge("register", registration, "fixture")
    expect(result.status).toBe("accepted")
    expect(m.userCreate).not.toHaveBeenCalled()
    const update = m.write.mock.calls[0][1].$set
    expect(update.pending.passwordHash).toMatch(/^\$argon2id/)
    expect(update.pending).not.toHaveProperty("password")
  })

  it("never creates a password account for the configured administrator or an existing Google email", async () => {
    await requestEmailChallenge("register", { ...registration, email: "admin@example.test" }, "fixture")
    m.userFind.mockReturnValue(query({ authMethod: "google" }))
    await requestEmailChallenge("register", registration, "fixture")
    expect(m.write).not.toHaveBeenCalled()
  })

  it("rejects duplicate username or email at the unique-index race boundary", async () => {
    m.consume.mockReturnValue(query({ email: account.email, pending: { name: account.name, username: "learner", passwordHash: "fixture" } }))
    m.userCreate.mockRejectedValue({ code: 11000 })
    await expect(verifyRegistration(id, "123456", "fixture")).resolves.toBe(false)
    expect(m.userCreate).toHaveBeenCalledWith(expect.objectContaining({ normalizedEmail: account.email, role: "USER", emailVerifiedAt: expect.any(Date) }))
  })

  it("rejects invalid and unverified credentials and only queries verified accounts with enabled credentials", async () => {
    await expect(authorizePassword({ identifier: "learner", password }, request)).resolves.toBeNull()
    expect(m.loginAccounts).toHaveBeenCalledWith({ username: "learner", emailVerifiedAt: { $type: "date" }, passwordHash: { $type: "string" } })
    m.loginAccounts.mockReturnValue(loginQuery({ ...account, passwordHash: await hashPassword(password) }))
    await expect(authorizePassword({ identifier: account.email, password: "incorrect" }, request)).resolves.toBeNull()
    expect(m.userFinish).not.toHaveBeenCalled()
  })

  it("refuses ambiguous credential owners for the same identifier", async () => {
    const candidate = { ...account, passwordHash: await hashPassword(password) }
    m.loginAccounts.mockReturnValue(loginQuery(candidate, candidate))
    await expect(authorizePassword({ identifier: account.email, password }, request)).resolves.toBeNull()
    expect(m.userFinish).not.toHaveBeenCalled()
  })

  it("establishes MongoDB before credential lookup in a cold auth handler and retains the account version", async () => {
    m.loginAccounts.mockReturnValue(loginQuery({ ...account, passwordHash: await hashPassword(password) }))
    m.userFinish.mockReturnValue(query(account))
    await expect(authorizePassword({ identifier: " LEARNER ", password }, request)).resolves.toMatchObject({ id: account._id, accountVersion: 2 })
    expect(m.connect).toHaveBeenCalled()
    m.userFinish.mockClear()
    await authorizePassword({ identifier: "learner", password }, request)
    expect(m.userFinish).toHaveBeenCalledTimes(1)
    expect(m.userFinish.mock.calls[0][1]).not.toHaveProperty("$inc")
    expect(m.connect.mock.invocationCallOrder.at(-1)).toBeLessThan(m.loginAccounts.mock.invocationCallOrder.at(-1)!)
  })

  it("authenticates the existing Google administrator with its stored password and preserves ADMIN", async () => {
    const admin = { ...account, email: "admin@example.test", role: "ADMIN", authMethod: "google", passwordHash: await hashPassword("123456") }
    m.loginAccounts.mockReturnValue(loginQuery(admin))
    m.userFinish.mockReturnValue(query(admin))
    await expect(authorizePassword({ identifier: "ADMIN@EXAMPLE.TEST", password: "123456" }, request)).resolves.toMatchObject({ id: admin._id, accountVersion: 2 })
    expect(m.loginAccounts).toHaveBeenCalledWith({ email: "admin@example.test", emailVerifiedAt: { $type: "date" }, passwordHash: { $type: "string" } })
    expect(m.userFinish).toHaveBeenCalledWith(expect.objectContaining({ _id: admin._id, authMethod: "google" }), { $set: { lastLogin: expect.any(Date) } }, { returnDocument: "after" })
    expect(admin.role).toBe("ADMIN")
  })

  it("allows two independent device logins without rotating either session version", async () => {
    const candidate = { ...account, passwordHash: await hashPassword(password) }
    m.loginAccounts.mockReturnValue(loginQuery(candidate))
    m.userFinish.mockReturnValue(query(candidate))
    const [first, second] = await Promise.all([
      authorizePassword({ identifier: account.email, password }, request),
      authorizePassword({ identifier: account.email, password }, request),
    ])
    expect(first).toMatchObject({ id: account._id, accountVersion: account.sessionVersion })
    expect(second).toMatchObject({ id: account._id, accountVersion: account.sessionVersion })
    expect(m.userFinish).toHaveBeenCalledTimes(2)
    expect(m.userFinish.mock.calls.every(([, update]) => !("$inc" in update))).toBe(true)
  })
})

describe("email and reset challenges", () => {
  it("generates correctly sized independent secrets and purpose-bound keyed digests", () => {
    expect(randomCode()).toMatch(/^\d{6}$/)
    expect(authDigest(secret, "register", id, "123456")).not.toBe(authDigest(secret, "login", id, "123456"))
    expect(authDigest(secret, "reset", id, "123456")).not.toBe(authDigest(secret, "reset", id, "654321"))
  })

  it("requires unexpired, unconsumed challenges with fewer than five attempts", () => {
    const now = new Date()
    expect(openChallenge(id, "login", now)).toEqual({ id, purpose: "login", expiresAt: { $gt: now }, consumedAt: null, attempts: { $lt: 5 } })
  })

  it("preserves email quota for registration and reset and uses persisted send limits", async () => {
    expect(dailyAllowance(250, "login")).toBe(200)
    expect(dailyAllowance(250, "reset")).toBe(250)
    m.userFind.mockReturnValue(query(account))
    m.limit.mockImplementation(async (scope: string) => scope !== "email-daily")
    await expect(requestEmailChallenge("login", { email: account.email }, "fixture")).resolves.toMatchObject({ status: "accepted" })
    expect(m.limit).toHaveBeenCalledWith("email-ip", "fixture", 20, 3600000)
    expect(m.limit).toHaveBeenCalledWith("email-recipient", account.email, 5, 3600000)
    expect(m.limit).toHaveBeenCalledWith("email-daily", "brevo", 200, 86400000)
    expect(m.write).not.toHaveBeenCalled()
  })

  it("returns before Brevo, records sanitized provider failure diagnostics, and expires the challenge", async () => {
    m.userFind.mockReturnValue(query(account))
    m.send.mockRejectedValue(new EmailDeliveryError("rejected", 422))
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {})
    const result = await requestEmailChallenge("login", { email: account.email }, "fixture")
    expect(result.status).toBe("accepted")
    expect(m.after).toHaveBeenCalledTimes(1)
    expect(m.send).not.toHaveBeenCalled()
    await m.after.mock.calls[0][0]()
    expect(m.send).toHaveBeenCalledTimes(1)
    expect(m.write).toHaveBeenLastCalledWith({ id: "id" in result ? result.id : "" }, { $set: { expiresAt: expect.any(Date) }, $unset: { pending: 1 } })
    expect(errorLog).toHaveBeenCalledWith("Shourya email provider request failed", { purpose: "login", category: "rejected", status: 422 })
    expect(errorLog.mock.calls.flat().join(" ")).not.toContain(account.email)
    errorLog.mockRestore()
  })

  it("limits wrong codes and allows only one atomic winner under concurrent OTP verification", async () => {
    m.consume.mockReturnValueOnce(query({ accountId: account._id, sessionVersion: 2 })).mockReturnValue(query(null))
    m.userFinish.mockReturnValue(query(account))
    const results = await Promise.all([0, 1].map(() => authorizeOtp({ challenge: id, code: "123456" }, request)))
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(m.consume).toHaveBeenCalledWith(expect.objectContaining({ attempts: { $lt: 5 }, consumedAt: null, purpose: "login", expiresAt: { $gt: expect.any(Date) } }), expect.any(Object), { returnDocument: "before" })
    expect(m.write).toHaveBeenCalledWith(expect.objectContaining({ consumedAt: null }), { $inc: { attempts: 1 } })
  })

  it("uses the same reset challenge for Google ADMIN, Google USER, and password USER accounts", async () => {
    const records = [
      { ...account, email: "admin@example.test", normalizedEmail: "admin@example.test", authMethod: "google", role: "ADMIN" },
      { ...account, email: "google-user@example.test", normalizedEmail: "google-user@example.test", authMethod: "google", role: "USER" },
      { ...account, email: "learner@example.test", normalizedEmail: "learner@example.test", authMethod: "password", role: "USER" },
    ]
    m.userFind.mockReturnValueOnce(query(records[0])).mockReturnValueOnce(query(records[1])).mockReturnValueOnce(query(records[2]))
    for (const record of records) {
      const result = await requestEmailChallenge("reset", { email: record.email.toUpperCase() }, "fixture")
      expect(result.status).toBe("accepted")
    }
    expect(m.connect).toHaveBeenCalled()
    expect(m.connect.mock.invocationCallOrder[0]).toBeLessThan(m.userFind.mock.invocationCallOrder[0])
    expect(m.write).toHaveBeenCalledTimes(3)
    for (const [index, call] of m.write.mock.calls.entries()) {
      const challenge = call[1].$set
      expect(call[0]).toMatchObject({ email: records[index].email, purpose: "reset" })
      expect(challenge).toMatchObject({ accountId: records[index]._id, sessionVersion: 2, attempts: 0, expiresAt: expect.any(Date) })
      expect(challenge.digest).not.toContain("123456")
    }
    expect(m.after).toHaveBeenCalledTimes(3)
    expect(m.send).not.toHaveBeenCalled()
    for (const [callback] of m.after.mock.calls) await callback()
    expect(m.send).toHaveBeenCalledTimes(3)
    expect(m.send.mock.calls.map(([message]) => message.to)).toEqual(records.map(record => record.email))
  })

  it("does not create or send a challenge for an unknown email and returns the same public result", async () => {
    m.userFind.mockReturnValue(query(null))
    const result = await requestEmailChallenge("reset", { email: "unknown@example.test" }, "fixture")
    expect(result.status).toBe("accepted")
    expect(result).toHaveProperty("id")
    expect(m.write).not.toHaveBeenCalled()
    expect(m.send).not.toHaveBeenCalled()
  })

  it("returns the same generic response for eligible and unknown reset emails without awaiting delivery", async () => {
    m.userFind.mockReturnValue(query(account))
    m.send.mockImplementation(() => new Promise(() => {}))
    const eligible = await requestEmailChallenge("reset", { email: account.email }, "fixture")
    expect(eligible.status).toBe("accepted")
    expect(Object.keys(eligible).sort()).toEqual(["id", "status"])
    expect(m.after).toHaveBeenCalledTimes(1)
    expect(m.send).not.toHaveBeenCalled()

    vi.clearAllMocks()
    m.available.mockReturnValue({ EMAIL_OTP_SECRET: secret, EMAIL_DAILY_LIMIT: 250 })
    m.userFind.mockReturnValue(query(null))
    m.limit.mockResolvedValue(true)
    m.cooldown.mockResolvedValue(true)
    const unknown = await requestEmailChallenge("reset", { email: "unknown@example.test" }, "fixture")
    expect(unknown.status).toBe("accepted")
    expect(Object.keys(unknown).sort()).toEqual(["id", "status"])
    expect(m.after).not.toHaveBeenCalled()
    expect(m.send).not.toHaveBeenCalled()
  })

  it("rejects an expired reset OTP and records a sanitized expiration diagnostic", async () => {
    const expired = { id, purpose: "reset", expiresAt: new Date(Date.now() - 1000), attempts: 0, consumedAt: null }
    m.consume.mockReturnValue(query(null))
    m.find.mockReturnValue(query(expired))
    const infoLog = vi.spyOn(console, "info").mockImplementation(() => {})
    await expect(verifyPasswordRecoveryCode({ challenge: id, code: "123456" }, "fixture")).resolves.toBeNull()
    expect(m.write).toHaveBeenCalledWith(expect.objectContaining({ id, purpose: "reset" }), { $inc: { attempts: 1 } })
    expect(infoLog).toHaveBeenCalledWith("Shourya password recovery verification failed", expect.objectContaining({ reason: "expired" }))
    infoLog.mockRestore()
    expect(m.userUpdate).not.toHaveBeenCalled()
  })

  it("rejects an incorrect reset OTP and does not update the account", async () => {
    m.consume.mockReturnValue(query(null))
    m.find.mockReturnValue(query({ id, purpose: "reset", expiresAt: new Date(Date.now() + 60_000), attempts: 1, consumedAt: null }))
    await expect(verifyPasswordRecoveryCode({ challenge: id, code: "000000" }, "fixture")).resolves.toBeNull()
    expect(m.consume.mock.calls[0][0]).toMatchObject({ purpose: "reset", attempts: { $lt: 5 }, consumedAt: null })
    expect(m.userUpdate).not.toHaveBeenCalled()
  })

  it.each([
    ["Google-created USER", { ...account, _id: "507f1f77bcf86cd799439012", email: "google-user@example.test", role: "USER", authMethod: "google" }],
    ["password-based USER", { ...account, _id: "507f1f77bcf86cd799439013", email: "password-user@example.test", role: "USER", authMethod: "password" }],
  ])("completes recovery for a %s account without changing its role or identity", async (_label, target) => {
    m.consume.mockReturnValue(query({ id, purpose: "reset", accountId: target._id, email: target.email, sessionVersion: 2 }))
    m.userUpdate.mockResolvedValue({ modifiedCount: 1 })
    await expect(resetPassword({ challenge: id, proof: "b".repeat(64), password: "123456", confirmation: "123456" }, "fixture")).resolves.toBe(true)
    const [filter, update] = m.userUpdate.mock.calls[0]
    expect(filter._id).toBe(target._id)
    expect(filter).not.toHaveProperty("role")
    expect(filter).not.toHaveProperty("authMethod")
    expect(update.$set).not.toHaveProperty("role")
    expect(update.$set).not.toHaveProperty("googleId")
  })

  it("verifies one OTP, resets the same ADMIN account, invalidates sessions, and permits the new password", async () => {
    const admin = { ...account, email: "admin@example.test", normalizedEmail: "admin@example.test", role: "ADMIN", authMethod: "google" }
    m.userFind.mockReturnValue(query(admin))
    const challengeRequest = await requestEmailChallenge("reset", { email: admin.email }, "fixture")
    if (challengeRequest.status !== "accepted") throw new Error("Expected a neutral recovery response")
    await m.after.mock.calls[0][0]()
    const code = /Enter (\d{6})/.exec(m.send.mock.calls[0][0].text)?.[1]
    expect(code).toBeDefined()
    const storedChallenge = m.write.mock.calls[0][1].$set
    const challengeRecord = { ...storedChallenge, id: challengeRequest.id, email: admin.email, accountId: admin._id, sessionVersion: admin.sessionVersion }
    m.consume.mockReturnValueOnce(query(challengeRecord)).mockReturnValueOnce(query(null))
      .mockReturnValueOnce(query({ ...challengeRecord, verificationDigest: "fixture-proof-digest", verifiedAt: new Date(), consumedAt: new Date(), completedAt: null }))
    m.userUpdate.mockResolvedValue({ modifiedCount: 1 })
    const proof = await verifyPasswordRecoveryCode({ challenge: challengeRequest.id, code }, "fixture")
    expect(proof).toMatch(/^[a-f0-9]{64}$/)
    expect(m.connect.mock.invocationCallOrder[1]).toBeLessThan(m.consume.mock.invocationCallOrder[0])
    expect(m.write.mock.calls[1][1].$set).toMatchObject({ verifiedAt: expect.any(Date), verificationDigest: expect.any(String) })
    m.find.mockReturnValue(query({ ...challengeRecord, expiresAt: new Date(Date.now() + 60_000), attempts: 0, consumedAt: new Date() }))
    await expect(verifyPasswordRecoveryCode({ challenge: challengeRequest.id, code }, "fixture")).resolves.toBeNull()
    const otpFilter = m.consume.mock.calls[0][0]
    m.consume.mockReset()
    const proofChallenge = { ...challengeRecord, verificationDigest: "fixture-proof-digest", verifiedAt: new Date(), consumedAt: new Date(), completedAt: null }
    m.consume.mockReturnValueOnce(query(proofChallenge)).mockReturnValue(query(null))
    const input = { challenge: challengeRequest.id, proof, password: "123456", confirmation: "123456" }
    await expect(resetPassword(input, "fixture")).resolves.toBe(true)
    await expect(resetPassword(input, "fixture")).resolves.toBe(false)
    expect(otpFilter).toMatchObject({ id: challengeRequest.id, purpose: "reset", attempts: { $lt: 5 }, consumedAt: null, expiresAt: { $gt: expect.any(Date) } })
    const [filter, update] = m.userUpdate.mock.calls[0]
    expect(filter).toMatchObject({ _id: admin._id, emailVerifiedAt: { $type: "date" } })
    expect(filter.$and).toContainEqual({ sessionVersion: admin.sessionVersion })
    expect(filter).not.toHaveProperty("role")
    expect(filter).not.toHaveProperty("authMethod")
    expect(update).toMatchObject({ $set: { passwordHash: expect.stringMatching(/^\$argon2id/), passwordUpdatedAt: expect.any(Date) }, $inc: { sessionVersion: 1 } })
    await expect(verifyPassword("123456", update.$set.passwordHash)).resolves.toBe(true)
    m.loginAccounts.mockReturnValue(loginQuery({ ...admin, passwordHash: update.$set.passwordHash, sessionVersion: 3 }))
    m.userFinish.mockReturnValue(query({ ...admin, sessionVersion: 3 }))
    await expect(authorizePassword({ identifier: admin.email, password: "123456" }, request)).resolves.toMatchObject({ id: admin._id, accountVersion: 3 })
    expect(m.connect).toHaveBeenCalled()
  })

  it("reports unconfigured delivery without reserving quota or touching accounts", async () => {
    m.available.mockReturnValue(null)
    await expect(requestEmailChallenge("login", { email: account.email }, "fixture")).resolves.toEqual({ status: "unavailable" })
    expect(m.limit).not.toHaveBeenCalled()
    expect(m.userFind).not.toHaveBeenCalled()
  })
})
