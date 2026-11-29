import { describe, expect, it } from "vitest"
import { validateEnvironment } from "../../src/lib/validation/env"
import { preferencesSchema } from "../../src/lib/validation/preferences"
import { resolveGoogleIdentity } from "../../src/lib/auth/identity"

const environment = {
  MONGODB_URI: "mongodb://localhost/other",
  MONGODB_DB_NAME: "shourya",
  AUTH_GOOGLE_ID: "fixture",
  AUTH_GOOGLE_SECRET: "fixture",
  AUTH_SECRET: "x".repeat(32),
  AUTH_URL: "http://localhost:3000",
  ADMIN_EMAIL: "Admin@example.test",
}
const profile = { sub: "persistent-google-id", email: "Admin@example.test", email_verified: true, name: "Aspirant" }

describe("environment and authorization", () => {
  it("requires an explicit Shourya database", () => {
    expect(validateEnvironment(environment).MONGODB_DB_NAME).toBe("shourya")
    expect(() => validateEnvironment({ ...environment, MONGODB_DB_NAME: "other" })).toThrow("MONGODB_DB_NAME")
  })

  it("names invalid fields without printing credentials", () => {
    expect(() => validateEnvironment({ ...environment, AUTH_SECRET: "private-fixture" })).toThrow(/^Invalid server configuration for AUTH_SECRET$/)
  })

  it("authorizes verified administrator email", () => {
    expect(resolveGoogleIdentity(profile, "admin@example.test")?.role).toBe("ADMIN")
  })

  it("assigns ordinary users the default role and retains the stable Google identifier", () => {
    const account = resolveGoogleIdentity({ ...profile, email: "member@example.test" }, "admin@example.test")
    expect(account).toMatchObject({ googleId: profile.sub, role: "USER" })
  })

  it("rejects unverified Google identities", () => {
    expect(resolveGoogleIdentity({ ...profile, email_verified: false }, "admin@example.test")).toBeNull()
  })

  it("validates preferences", () => {
    expect(preferencesSchema.safeParse({ theme: "dark", timezone: "Asia/Kolkata" }).success).toBe(true)
    expect(preferencesSchema.safeParse({ theme: "dark", timezone: "Invalid/Zone" }).success).toBe(false)
    expect(preferencesSchema.safeParse({ theme: "auto", timezone: "Asia/Kolkata" }).success).toBe(false)
  })
})
