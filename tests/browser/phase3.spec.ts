import { expect, test, type Page } from "@playwright/test"
import { encode } from "next-auth/jwt"
import { execFileSync } from "node:child_process"

const isolated = process.env.SHOURYA_E2E === "isolated-phase2" && /^mongodb:\/\/127\.0\.0\.1:\d+\/shourya$/.test(process.env.MONGODB_URI ?? "")

async function capture(page: Page, folder: string, name: string) {
  const viewport = page.viewportSize()!
  await expect.poll(() => page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(viewport.width)
  await page.screenshot({ path: "visual-review/phase-3-" + folder + "/" + name + ".png", fullPage: true, style: "nextjs-portal{display:none!important}" })
}

test("public landing and isolated visual concepts", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /Built for the skies/ })).toBeVisible()
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toHaveAttribute("href", "/login")
  await expect(page.getByRole("link", { name: "Get started" }).first()).toHaveAttribute("href", "/login?view=register")
  await expect(page.getByText("Illustrative preparation data", { exact: true }).first()).toBeVisible()
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
    for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await capture(page, "after", "landing-" + width + "-" + colorScheme)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const concept of ["editorial", "productivity"]) {
      await page.goto("/preview/overview?concept=" + concept)
      await expect(page.locator(".briefing")).toHaveAttribute("data-concept", concept)
      await capture(page, "concepts", concept + "-" + colorScheme)
    }
    await page.goto("/")
  }
})

test("record, compare, edit and remove private mock results", async ({ browser, baseURL }) => {
  test.skip(!isolated, "Run with the isolated preparation fixture.")
  test.setTimeout(300000)
  execFileSync(process.execPath, ["scripts/initialize-phase21.mjs", "--apply"])
  async function open(id: string, admin = false, record = false) {
    const context = await browser.newContext({
      baseURL, viewport: { width: 1440, height: 900 },
      ...(record && process.env.SHOURYA_RECORD_MOTION === "1" ? { recordVideo: { dir: "test-results/phase3-video", size: { width: 1440, height: 900 } } } : {}),
    })
    const token = await encode({ token: { accountId: id, ...(admin ? {} : { accountVersion: 0 }) }, secret: process.env.AUTH_SECRET!, salt: "authjs.session-token" })
    await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
    return context.newPage()
  }
  const page = await open(process.env.SHOURYA_TEST_STUDENT!, false, true)
  const other = await open(process.env.SHOURYA_TEST_OTHER!)
  const admin = await open(process.env.SHOURYA_TEST_ADMIN!, true)
  try {
    await page.goto("/")
    await expect(page.getByRole("link", { name: "Open dashboard" }).first()).toBeVisible()
    await page.getByRole("link", { name: "Workspace" }).click()
    await page.goto("/dashboard/exams")
    const selectAfcat = page.getByRole("button", { name: "Select AFCAT", exact: true })
    if (await selectAfcat.count()) {
      await selectAfcat.click()
      await expect(page.locator(".target-exam[data-active=true]")).toContainText("AFCAT")
    }
    await page.goto("/dashboard")
    await expect(page.locator(".brief-primary")).toContainText("AFCAT")
    expect((await page.locator(".brief-primary").boundingBox())!.width).toBeGreaterThan((await page.locator(".brief-secondary").boundingBox())!.width * 2)
    await page.locator(".brief-primary").hover()
    await page.goto("/dashboard/exams")
    await page.getByRole("button", { name: "Select CDS" }).click()
    await expect(page.locator(".target-exam[data-active=true]")).toContainText("CDS")
    await page.goto("/dashboard")
    await expect(page.locator(".brief-primary")).toContainText("CDS")
    await page.goto("/dashboard/exams")
    await page.getByRole("button", { name: "Select AFCAT" }).click()
    await expect(page.locator(".target-exam[data-active=true]")).toContainText("AFCAT")
    await page.goto("/dashboard/mocks?type=Chapter")
    await page.getByRole("button", { name: "Record test" }).click()
    const form = page.getByRole("dialog")
    await form.getByLabel("Test name").fill("Fixture percentage test")
    await form.getByLabel("Test type").selectOption("Subject")
    await form.locator('select[name="subject"]').selectOption({ label: "Mathematics" })
    await form.getByLabel("Test type").selectOption("Chapter")
    await form.getByRole("checkbox", { name: "Percentage", exact: true }).check()
    await form.getByLabel("Questions attempted").fill("7")
    await form.locator('input[name="obtained"]').fill("-2")
    await form.locator('input[name="maximum"]').fill("25")
    await page.emulateMedia({ colorScheme: "light" })
    await capture(page, "after", "mock-form-light")
    await page.emulateMedia({ colorScheme: "dark" })
    await capture(page, "after", "mock-form-dark")
    await page.emulateMedia({ colorScheme: "light" })
    await form.getByRole("button", { name: "Save test" }).click()
    await expect(page.getByText("Fixture percentage test")).toBeVisible()
    await expect(page.locator(".intel-metrics > div").filter({ hasText: "Weighted accuracy" })).toContainText("0 tests with counts")
    await other.goto("/dashboard/mocks?type=Chapter")
    await expect(other.getByText("Fixture percentage test")).toHaveCount(0)
    await page.getByText("Fixture percentage test").click()
    await page.getByRole("button", { name: "Edit", exact: true }).click()
    await form.locator('input[name="obtained"]').fill("12")
    await form.getByRole("button", { name: "Save test" }).click()
    await expect(page.locator(".intel-test summary")).toContainText("48%")
    await page.goto("/dashboard/planner")
    const builder = page.locator("#add-targets")
    await builder.getByRole("button", { name: "English", exact: true }).click()
    await builder.getByRole("button", { name: /^Error Detection / }).click()
    await builder.getByRole("checkbox", { name: "Revise notes", exact: true }).check()
    await builder.getByRole("button", { name: "Add to today's targets" }).click()
    await expect(builder.getByRole("status")).toHaveText("Targets saved.")
    await page.goto("/dashboard")
    const topic = page.locator(".target-group").filter({ has: page.getByRole("link", { name: "Error Detection", exact: true }) })
    await topic.getByRole("checkbox").check()
    await expect(topic.getByRole("status")).toHaveText("Saved.")
    await page.goto("/dashboard/journal")
    await expect(page.getByRole("region", { name: "Selected date" })).toContainText("Fixture percentage test")
    await expect(page.getByRole("region", { name: "Selected date" })).toContainText("Error Detection")
    await page.getByRole("link", { name: "Previous month" }).click()
    await page.getByRole("link", { name: "Next month" }).click()
    await page.locator(".intel-calendar a").first().click()
    await expect(page.locator(".intel-calendar a[aria-current=date]")).toBeVisible()
    await page.goto("/dashboard/analytics?view=activity")
    await expect(page.getByRole("heading", { name: "Checklist activities" })).toBeVisible()
    await page.getByRole("link", { name: "90 days" }).click()
    await expect(page.getByRole("link", { name: "90 days" })).toHaveAttribute("aria-current", "page")
    await page.getByRole("button", { name: "Weekly %", exact: true }).click()
    await expect(page.getByRole("button", { name: "Weekly %", exact: true })).toHaveAttribute("aria-pressed", "true")
    const routes = [["overview", "/dashboard"], ["examinations", "/dashboard/exams"], ["mocks", "/dashboard/mocks?type=Chapter"], ["calendar", "/dashboard/journal"], ["progress", "/dashboard/analytics"], ["activities", "/dashboard/analytics?view=activity"]]
    for (const colorScheme of ["light", "dark"] as const) {
      for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
        await page.setViewportSize({ width, height })
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
        for (const [name, route] of routes) {
          await page.goto(route)
          await expect(page.locator("main h1")).toBeVisible()
          await capture(page, "after", name + "-" + width + "-" + colorScheme)
        }
        await admin.setViewportSize({ width, height })
        await admin.emulateMedia({ colorScheme, reducedMotion: "reduce" })
        await admin.goto("/admin?section=chapters")
        await expect(admin.getByRole("heading", { name: "Administration" })).toBeVisible()
        await capture(admin, "after", "administration-" + width + "-" + colorScheme)
      }
    }
    await page.goto("/dashboard/mocks?type=Chapter")
    await page.getByText("Fixture percentage test").click()
    await page.getByRole("button", { name: "Remove", exact: true }).click()
    await page.getByRole("button", { name: "Confirm removal" }).click()
    await expect(page.getByText("Fixture percentage test")).toHaveCount(0)
  } finally {
    await Promise.all([page.context().close(), other.context().close(), admin.context().close()])
    if (process.env.SHOURYA_RECORD_MOTION === "1") await page.video()?.saveAs("visual-review/phase-3-motion/preparation-workspace.webm")
  }
})
