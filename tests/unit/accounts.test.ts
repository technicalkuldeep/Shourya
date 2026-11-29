import { beforeEach, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  init: vi.fn(),
  upsert: vi.fn(),
  exists: vi.fn(),
  update: vi.fn(),
  requireAccount: vi.fn(),
  revalidate: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("@/lib/database/connect", () => ({ connectDatabase: mocks.connect }))
vi.mock("@/models/user", () => ({
  User: { init: mocks.init, exists: mocks.exists, findOneAndUpdate: mocks.upsert, updateOne: mocks.update },
}))
vi.mock("@/auth", () => ({ signIn: vi.fn(), signOut: vi.fn() }))
vi.mock("next-auth", () => ({ AuthError: Error }))
vi.mock("@/lib/auth/guards", () => ({ requireAccount: mocks.requireAccount }))
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }))

import { recordLogin } from "../../src/services/accounts"
import { savePreferences } from "../../src/app/actions"

const identity = { googleId: "subject-1", email: "sample@example.test", name: "Sample", image: "", role: "USER" as const }

beforeEach(() => vi.resetAllMocks())

it("looks up the same Google subject on repeat login and preserves preferences", async () => {
  mocks.upsert.mockResolvedValue({ id: "stable-account-id" })
  await expect(recordLogin(identity)).resolves.toEqual({ id: "stable-account-id", version: 0 })
  await expect(recordLogin({ ...identity, name: "Updated name" })).resolves.toEqual({ id: "stable-account-id", version: 0 })
  expect(mocks.init).toHaveBeenCalledTimes(2)
  expect(mocks.upsert).toHaveBeenLastCalledWith(
    { googleId: identity.googleId },
    { $set: { name: "Updated name", email: identity.email, normalizedEmail: identity.email, authMethod: "google", emailVerifiedAt: expect.any(Date), image: "", role: "USER", lastLogin: expect.any(Date) }, $setOnInsert: { googleId: identity.googleId } },
    { upsert: true, returnDocument: "after" },
  )
})

it("recovers a concurrent duplicate-key error by updating the existing account", async () => {
  mocks.upsert.mockRejectedValueOnce({ code: 11000 }).mockResolvedValueOnce({ id: "stable-account-id" })
  await expect(recordLogin(identity)).resolves.toEqual({ id: "stable-account-id", version: 0 })
  expect(mocks.upsert).toHaveBeenLastCalledWith({ googleId: identity.googleId }, { $set: expect.any(Object) }, { returnDocument: "after" })
})

it("does not link Google to an account that already holds the same email", async () => {
  mocks.exists.mockResolvedValue({ _id: "password-account" })
  await expect(recordLogin(identity)).rejects.toThrow("Account sign-in conflict")
  expect(mocks.upsert).not.toHaveBeenCalled()
})

it("persists settings only to the session account", async () => {
  mocks.requireAccount.mockResolvedValue({ _id: "session-account" })
  mocks.update.mockResolvedValue({ matchedCount: 1 })
  const form = new FormData()
  form.set("accountId", "different-account")
  form.set("theme", "dark")
  form.set("timezone", "Asia/Kolkata")
  await expect(savePreferences("", form)).resolves.toBe("Preferences saved.")
  expect(mocks.update).toHaveBeenCalledWith({ _id: "session-account" }, { $set: { preferences: { theme: "dark", timezone: "Asia/Kolkata" } } })
})

it("rejects invalid settings before writing", async () => {
  mocks.requireAccount.mockResolvedValue({ _id: "session-account" })
  await expect(savePreferences("", new FormData())).resolves.toContain("valid theme and timezone")
  expect(mocks.update).not.toHaveBeenCalled()
})
