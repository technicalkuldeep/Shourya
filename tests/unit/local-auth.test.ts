import { beforeEach, describe, expect, it, vi } from "vitest"
import { accountCredentialInput, adminResetInput, registrationInput, resetInput, usernameInput } from "../../src/lib/auth/inputs"
import { authDigest, dailyAllowance, openChallenge, randomCode, resetToken } from "../../src/lib/auth/challenge"
import { hashPassword, verifyPassword } from "../../src/lib/auth/password"

const m = vi.hoisted(() => ({
  userFind: vi.fn(), loginAccounts: vi.fn(), userCreate: vi.fn(), userFinish: vi.fn(), userUpdate: vi.fn(),
  write: vi.fn(), find: vi.fn(), consume: vi.fn(), available: vi.fn(), send: vi.fn(),
  limit: vi.fn(), cooldown: vi.fn(), after: vi.fn(), connect: vi.fn(),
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
}))
vi.mock("../../src/services/auth-rate", () => ({ takeLimit: m.limit, takeCooldown: m.cooldown, requestAddress: () => "127.0.0.1" }))

import { authorizeOtp, authorizePassword, requestAdminRecovery, requestEmailChallenge, resetAdminPassword, resetPassword, verifyRegistration } from "../../src/services/local-auth"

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
    expect(resetInput.safeParse({ token: resetToken(), password: "123456", confirmation: "123456" }).success).toBe(true)
    expect(adminResetInput.safeParse({ challenge: id, code: "123456", password: "123456", confirmation: "123456" }).success).toBe(true)
    expect(adminResetInput.safeParse({ challenge: id, code: "123456", password: "12345", confirmation: "12345" }).success).toBe(false)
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
    expect(resetToken()).toMatch(/^[a-f0-9]{64}$/)
    expect(resetToken()).not.toBe(resetToken())
    expect(authDigest(secret, "register", id, "123456")).not.toBe(authDigest(secret, "login", id, "123456"))
  })

  it("requires unexpired, unconsumed tokens with fewer than five attempts", () => {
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

  it("neutralizes provider failures and expires the issued challenge", async () => {
    m.userFind.mockReturnValue(query(account))
    m.send.mockRejectedValue(new Error("Provider failure fixture"))
    const result = await requestEmailChallenge("login", { email: account.email }, "fixture")
    await m.after.mock.calls[0][0]()
    expect(m.write).toHaveBeenLastCalledWith({ id: "id" in result ? result.id : "" }, { $set: { expiresAt: expect.any(Date) }, $unset: { pending: 1 } })
  })

  it("limits wrong codes and allows only one atomic winner under concurrent OTP verification", async () => {
    m.consume.mockReturnValueOnce(query({ accountId: account._id, sessionVersion: 2 })).mockReturnValue(query(null))
    m.userFinish.mockReturnValue(query(account))
    const results = await Promise.all([0, 1].map(() => authorizeOtp({ challenge: id, code: "123456" }, request)))
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(m.consume).toHaveBeenCalledWith(expect.objectContaining({ attempts: { $lt: 5 }, consumedAt: null, purpose: "login", expiresAt: { $gt: expect.any(Date) } }), expect.any(Object), { returnDocument: "before" })
    expect(m.write).toHaveBeenCalledWith(expect.objectContaining({ consumedAt: null }), { $inc: { attempts: 1 } })
  })

  it("rejects expired resets and prevents reuse while rotating all credential session versions", async () => {
    const input = { token: resetToken(), password, confirmation: password }
    m.find.mockReturnValueOnce(query(null)).mockReturnValue(query({ id, accountId: account._id, sessionVersion: 2 }))
    await expect(resetPassword(input, "fixture")).resolves.toBe(false)
    m.consume.mockReturnValueOnce(query({ id })).mockReturnValue(query(null))
    m.userUpdate.mockResolvedValue({ modifiedCount: 1 })
    await expect(resetPassword(input, "fixture")).resolves.toBe(true)
    await expect(resetPassword(input, "fixture")).resolves.toBe(false)
    expect(m.userUpdate).toHaveBeenCalledTimes(1)
    expect(m.userUpdate).toHaveBeenCalledWith(expect.objectContaining({ sessionVersion: 2 }), { $set: { passwordHash: expect.stringMatching(/^\$argon2id/), passwordUpdatedAt: expect.any(Date) }, $inc: { sessionVersion: 1 } })
  })

  it("sends administrator recovery only to the configured verified Google admin and gives a generic response", async () => {
    const admin = { _id: account._id, sessionVersion: 4 }
    m.userFind.mockReturnValue(query(admin))
    const result = await requestAdminRecovery({ email: " ADMIN@EXAMPLE.TEST " }, "fixture")
    expect(result.status).toBe("accepted")
    expect(m.userFind).toHaveBeenCalledWith({ email: "admin@example.test", role: "ADMIN", authMethod: "google", googleId: { $not: /^local:/ }, emailVerifiedAt: { $type: "date" } })
    const saved = m.write.mock.calls[0][1].$set
    expect(m.write.mock.calls[0][0]).toMatchObject({ email: "admin@example.test", purpose: "admin-reset" })
    expect(saved).toMatchObject({ accountId: account._id, sessionVersion: 4, expiresAt: expect.any(Date) })
    expect(saved.digest).not.toContain("123456")
    expect(m.after).toHaveBeenCalledTimes(1)
    await m.after.mock.calls[0][0]()
    expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ to: "admin@example.test" }))
    m.userFind.mockReturnValue(query(null))
    const unknown = await requestAdminRecovery({ email: "someone@example.test" }, "fixture")
    expect(unknown.status).toBe("accepted")
    expect(unknown).toHaveProperty("id")
  })

  it("consumes admin recovery OTP once, rejects expiry/reuse, and updates only the existing admin account", async () => {
    const input = { challenge: id, code: "123456", password: "123456", confirmation: "123456" }
    m.consume.mockReturnValueOnce(query(null)).mockReturnValueOnce(query({ id, accountId: account._id, sessionVersion: 3 }))
    m.userUpdate.mockResolvedValue({ modifiedCount: 1 })
    await expect(resetAdminPassword(input, "fixture")).resolves.toBe(false)
    await expect(resetAdminPassword(input, "fixture")).resolves.toBe(true)
    await expect(resetAdminPassword(input, "fixture")).resolves.toBe(false)
    expect(m.userUpdate).toHaveBeenCalledWith(expect.objectContaining({ _id: account._id, email: "admin@example.test", role: "ADMIN", authMethod: "google", sessionVersion: 3 }), {
      $set: { passwordHash: expect.stringMatching(/^\$argon2id/), passwordUpdatedAt: expect.any(Date) }, $inc: { sessionVersion: 1 },
    })
    expect(m.consume.mock.calls.at(-1)?.[0]).toMatchObject({ id, purpose: "admin-reset", attempts: { $lt: 5 }, consumedAt: null })
    expect(m.write).toHaveBeenCalledWith(expect.objectContaining({ purpose: "admin-reset" }), { $inc: { attempts: 1 } })
    expect(m.connect).toHaveBeenCalled()
    expect(m.connect.mock.invocationCallOrder.at(-1)).toBeLessThan(m.consume.mock.invocationCallOrder.at(-1)!)
  })

  it("reports unconfigured delivery without reserving quota or touching accounts", async () => {
    m.available.mockReturnValue(null)
    await expect(requestEmailChallenge("login", { email: account.email }, "fixture")).resolves.toEqual({ status: "unavailable" })
    expect(m.limit).not.toHaveBeenCalled()
    expect(m.userFind).not.toHaveBeenCalled()
  })
})
