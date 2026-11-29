import { beforeEach, expect, it, vi } from "vitest"

const m = vi.hoisted(() => ({ auth: vi.fn(), find: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("react", () => ({ cache: (fn: unknown) => fn }))
vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }))
vi.mock("@/auth", () => ({ auth: m.auth }))
vi.mock("@/services/accounts", () => ({ findAccount: m.find }))
vi.mock("@/lib/env", () => ({ env: () => ({ ADMIN_EMAIL: "admin@example.test" }) }))

import { currentAccount, isAdministrator } from "../../src/lib/auth/guards"

beforeEach(() => vi.resetAllMocks())

it("preserves verified legacy Google administrators without admitting credential impersonators", () => {
  const admin = { email: "admin@example.test", role: "ADMIN", googleId: "google-subject" }
  expect(isAdministrator(admin)).toBe(true)
  expect(isAdministrator({ ...admin, authMethod: "password" })).toBe(false)
  expect(isAdministrator({ ...admin, googleId: "local:fixture" })).toBe(false)
  expect(isAdministrator({ ...admin, email: "other@example.test" })).toBe(false)
})

it("rejects pre-reset sessions and keeps legacy Google sessions compatible", async () => {
  m.auth.mockResolvedValue({ accountId: "local-fixture", accountVersion: 2 })
  m.find.mockResolvedValue({ authMethod: "password", sessionVersion: 3, emailVerifiedAt: new Date() })
  await expect(currentAccount()).resolves.toBeNull()
  m.auth.mockResolvedValue({ accountId: "legacy-google" })
  m.find.mockResolvedValue({ googleId: "legacy-google" })
  await expect(currentAccount()).resolves.toEqual({ googleId: "legacy-google" })
})
