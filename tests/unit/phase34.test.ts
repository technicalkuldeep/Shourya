import { expect, it } from "vitest"
import { preparationFrom } from "@/lib/preparation/phase22"
import { accountCredentialInput } from "@/lib/auth/inputs"

it("clamps preparation reports to the configured account period only", () => {
  expect(preparationFrom("2026-11-01", "2026-11-30")).toBe("2026-11-30")
  expect(preparationFrom("2026-12-01", "2026-11-30")).toBe("2026-12-01")
  expect(preparationFrom(undefined, "2026-11-30")).toBe("2026-11-30")
  expect(preparationFrom("2026-11-01")).toBe("2026-11-01")
})

it("normalizes account handles and enforces separate password confirmation", () => {
  expect(accountCredentialInput.parse({ username: " Example.Handle " }).username).toBe("example.handle")
  expect(accountCredentialInput.safeParse({ username: "example@email.test" }).success).toBe(false)
  expect(accountCredentialInput.safeParse({ username: "fixture", password: "fixture password one", confirmation: "fixture password two" }).success).toBe(false)
})
