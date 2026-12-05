import { beforeEach, describe, expect, it, vi } from "vitest"

const m = vi.hoisted(() => ({
  auth: vi.fn(), requireAccount: vi.fn(), connect: vi.fn(), findById: vi.fn(), exists: vi.fn(), updateOne: vi.fn(),
  signOut: vi.fn(), signIn: vi.fn(), revalidate: vi.fn(), takeLimit: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidatePath: m.revalidate }))
vi.mock("@/auth", () => ({ auth: m.auth, signIn: m.signIn, signOut: m.signOut }))
vi.mock("@/lib/auth/guards", () => ({ requireAccount: m.requireAccount }))
vi.mock("@/lib/database/connect", () => ({ connectDatabase: m.connect }))
vi.mock("@/models/user", () => ({ User: { init: vi.fn(), findById: m.findById, exists: m.exists, updateOne: m.updateOne } }))
vi.mock("@/lib/auth/password", () => ({
  hashPassword: vi.fn(async (password: string) => "fixture-hash:" + password),
  verifyPassword: vi.fn(async (password: string, encoded: string) => encoded === "fixture-hash:" + password),
}))
vi.mock("@/services/auth-rate", () => ({ takeLimit: m.takeLimit }))

import { saveAccountCredentials } from "../../src/app/dashboard/settings/credentials"

const accountId = "507f1f77bcf86cd799439011"
const record = {
  _id: { toString: () => accountId }, email: "admin@example.test", normalizedEmail: "admin@example.test", username: "admin",
  googleId: "trusted-google-subject", authMethod: "google", role: "ADMIN", emailVerifiedAt: new Date(),
  sessionVersion: 2, preferences: { timezone: "Asia/Kolkata", theme: "system" },
}

function form(password: string, currentPassword = "") {
  const data = new FormData()
  data.set("username", "admin")
  data.set("currentPassword", currentPassword)
  data.set("password", password)
  data.set("confirmation", password)
  return data
}

beforeEach(() => {
  vi.resetAllMocks()
  m.requireAccount.mockResolvedValue(record)
  m.auth.mockResolvedValue({ accountId, accountVersion: 2, googleAuthenticatedAt: Date.now() })
  m.findById.mockReturnValue({ select: () => ({ lean: async () => record }) })
  m.exists.mockResolvedValue(null)
  m.updateOne.mockResolvedValue({ modifiedCount: 1 })
  m.signOut.mockResolvedValue(undefined)
  m.takeLimit.mockResolvedValue(true)
})

describe("administrator password settings", () => {
  it("enrolls a six-digit numeric password on the same Google admin account", async () => {
    expect(await saveAccountCredentials(form("123456"))).toBe("Username saved.")
    const [filter, update] = m.updateOne.mock.calls[0]
    expect(filter).toMatchObject({ _id: record._id, passwordHash: { $exists: false } })
    expect(update.$set).toMatchObject({ username: "admin", normalizedEmail: record.email, passwordHash: "fixture-hash:123456" })
    expect(update.$set).not.toHaveProperty("role")
    expect(update.$set).not.toHaveProperty("googleId")
    expect(update.$set).not.toHaveProperty("authMethod")
    expect(update.$inc).toEqual({ sessionVersion: 1 })
    expect(m.signOut).toHaveBeenCalledWith({ redirectTo: "/login" })
  })

  it("requires the current password to change it and stores the new hash on the same account", async () => {
    const current = { ...record, passwordHash: "fixture-hash:old-secret" }
    m.findById.mockReturnValue({ select: () => ({ lean: async () => current }) })
    expect(await saveAccountCredentials(form("123456", "old-secret"))).toBe("Username saved.")
    expect(m.updateOne.mock.calls[0][0]).toMatchObject({ _id: record._id, passwordHash: current.passwordHash })
    expect(m.updateOne.mock.calls[0][1].$set.passwordHash).toBe("fixture-hash:123456")
    expect(m.updateOne.mock.calls[0][1].$set).not.toHaveProperty("role")
    expect(m.updateOne.mock.calls[0][1].$inc).toEqual({ sessionVersion: 1 })
  })

  it("does not change the password when the current password is wrong", async () => {
    const current = { ...record, passwordHash: "fixture-hash:old-secret" }
    m.findById.mockReturnValue({ select: () => ({ lean: async () => current }) })
    expect(await saveAccountCredentials(form("123456", "incorrect"))).toBe("Enter your current account password.")
    expect(m.updateOne).not.toHaveBeenCalled()
  })
})
