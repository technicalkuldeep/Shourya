import { expect, test } from "@playwright/test"

test("password entry supports visibility, autofill and accessible recovery navigation", async ({ page }) => {
  await page.goto("/login")
  const password = page.getByLabel("Password", { exact: true })
  await expect(password).toHaveAttribute("autocomplete", "current-password")
  await expect(page.getByLabel("Username or email")).toHaveAttribute("autocomplete", "username")
  await page.getByRole("button", { name: "Show password" }).click()
  await expect(password).toHaveAttribute("type", "text")
  await page.getByRole("button", { name: "Hide password" }).click()
  await expect(password).toHaveAttribute("type", "password")
  await page.getByRole("link", { name: "Forgot password?" }).click()
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible()
})

test("registration and recovery remain honest when email is not configured", async ({ page }) => {
  await page.goto("/login?view=register")
  const registration = page.getByRole("button", { name: "Continue", exact: true })
  if (await registration.isEnabled()) test.skip(true, "Email is configured in this workspace")
  await expect(page.getByRole("status")).toContainText("Email delivery is currently unavailable")
  await expect(page.getByLabel("Confirm password", { exact: true })).toHaveAttribute("autocomplete", "new-password")
  await page.getByLabel("Password", { exact: true }).fill("a long test password")
  await expect(page.getByText("Minimum length met.", { exact: false })).toBeVisible()
  await page.goto("/login?view=forgot")
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Send recovery code" })).toBeDisabled()
  await expect(page.getByRole("link", { name: /administrator/i })).toHaveCount(0)
})

test("mobile verification and registration have no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const view of ["register", "verify", "forgot", "email"]) {
    await page.goto("/login?view=" + view)
    await expect(page.locator("h1")).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  }
  await page.goto("/login?view=verify")
  const code = page.getByLabel("Six-digit code")
  await expect(code).toHaveAttribute("autocomplete", "one-time-code")
  await code.fill("123456")
  await expect(page.locator(".access-code-slots")).toHaveText("123456")
  await expect(page.getByRole("button", { name: "Verify email" })).toBeDisabled()
})

test("exam photographs identify the correct academy and aviation source", async ({ page }) => {
  await page.goto("/preview")
  await expect(page.getByRole("img", { name: /Chetwode Building at the Indian Military Academy/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /aircraft in formation at Exercise Garuda VII/ })).toBeVisible()
})
