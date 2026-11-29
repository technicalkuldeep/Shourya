import { expect, test, type Page } from "@playwright/test"
import { encode } from "next-auth/jwt"
import mongoose from "mongoose"

const isolated = process.env.SHOURYA_E2E === "isolated-phase2" && process.env.SHOURYA_PRIVATE_FIXTURE === "1" &&
  /^mongodb:\/\/127\.0\.0\.1:\d+\/shourya$/.test(process.env.MONGODB_URI ?? "")
test.use({ video: process.env.SHOURYA_RECORD_MOTION === "1" ? { mode: "on", size: { width: 1440, height: 900 } } : "off" })
const sizes = [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]
async function capture(page: Page, folder: string, name: string) {
  await expect.poll(() => page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  if (name.startsWith("landing") || folder === "concepts") {
    for (const image of await page.locator(".field-site img, .flight-site img").all()) {
      await image.scrollIntoViewIfNeeded()
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  }
  await page.screenshot({ animations: "disabled", path: (name.startsWith("landing") || folder === "concepts" ? "visual-review/phase-3.2-" + folder : "visual-review/phase-3.3") + "/" + name + ".png", fullPage: true, style: "nextjs-portal{display:none!important}" })
}
test("landing navigation, concepts and responsive product showcase", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /Built for the skies/ })).toBeVisible()
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toHaveAttribute("href", "/login")
  await expect(page.getByRole("link", { name: "Get started" }).first()).toHaveAttribute("href", "/login?view=register")
  await expect(page.locator("body")).not.toContainText("Exam Applications")
  await page.getByRole("link", { name: "Workspace" }).click()
  await page.getByRole("button", { name: "Mock Tests", exact: true }).click()
  await expect(page.getByRole("img", { name: /Shourya Mock Tests/ })).toBeVisible()
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height }); await page.goto("/")
      await capture(page, "after", "landing-" + width + "-" + colorScheme)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const concept of ["editorial", "showcase", "productivity"]) {
      await page.goto("/preview/landing?concept=" + concept)
      await expect(page.locator("[data-landing-concept]")).toHaveAttribute("data-landing-concept", concept)
      await capture(page, "concepts", concept + "-" + colorScheme)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/")
  await page.getByLabel("Product menu").click()
  await expect(page.getByRole("navigation", { name: "Mobile product navigation" }).getByRole("link", { name: "Workspace" })).toBeVisible()
  if (process.env.SHOURYA_RECORD_MOTION === "1") {
    const video = page.video()
    await page.context().close()
    await video?.saveAs("visual-review/phase-3.2-motion/landing-showcase.webm")
  }
})

test("account isolation, legacy application lifecycle and safe export", async ({ browser, baseURL }) => {
  test.skip(!isolated, "Use the dedicated isolated private-applications fixture.")
  test.setTimeout(300000)
  async function open(id: string, password = false, record = false) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 },
      ...(record && process.env.SHOURYA_RECORD_MOTION === "1" ? { recordVideo: { dir: "test-results/phase31-video", size: { width: 1440, height: 900 } } } : {}) })
    const token = await encode({ secret: process.env.AUTH_SECRET!, salt: "authjs.session-token", token: { accountId: id, ...(password ? { accountVersion: 0 } : {}) } })
    await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
    return context.newPage()
  }
  const owner = await open(process.env.SHOURYA_TEST_ADMIN!, false, true)
  try {
    const response = await owner.goto("/dashboard/applications")
    expect(response?.headers()["cache-control"]).toContain("no-store")
    await expect(owner.getByRole("navigation", { name: "Workspace navigation" }).getByRole("link", { name: "Exam Applications" })).toBeVisible()
    await owner.getByRole("button", { name: "New application" }).click()
    const dialog = owner.getByRole("dialog")
    await capture(owner, "after", "create-application")
    await dialog.getByLabel("Examination name").fill("Fixture Defence Intake")
    await dialog.getByLabel("Job role").fill("Fixture flying role")
    await dialog.getByLabel("Expected SSB month").fill("2027-05")
    await dialog.getByLabel("Expected examination date").fill("2099-03-01")
    await dialog.getByLabel("Application fees (INR)").fill("125.50")
    await dialog.getByLabel("Login portal URL").fill("https://recruitment.example.test/")
    await capture(owner, "after", "defence-editor")
    await dialog.getByRole("button", { name: "Save application" }).click()
    await expect(dialog.getByRole("button", { name: "Edit Details" })).toBeVisible()
    await dialog.getByRole("button", { name: "Close", exact: true }).click()
    await expect(owner.locator(".application-stats").getByText("₹125.50")).toBeVisible()
    await owner.getByRole("button", { name: "New application" }).click()
    await dialog.getByLabel("Examination name").fill("=Fixture government")
    await dialog.getByLabel("Category").selectOption("Government Job")
    await expect(dialog.getByLabel("Expected SSB month")).toHaveCount(0)
    await capture(owner, "after", "government-editor")
    await dialog.getByRole("button", { name: "Save application" }).click()
    await expect(dialog.getByRole("button", { name: "Edit Details" })).toBeVisible()
    await dialog.getByRole("button", { name: "Close", exact: true }).click()
    await expect(owner.locator(".application-table").getByText("=Fixture government", { exact: true })).toBeVisible()
    await owner.getByLabel("Search applications").fill("Defence Intake")
    await expect(owner.locator(".application-table tbody tr")).toHaveCount(1)
    await owner.getByLabel("Search applications").clear()
    await owner.getByRole("button", { name: "Upcoming", exact: true }).click()
    await expect(owner.locator(".application-table tbody tr")).toHaveCount(1)
    await owner.getByRole("button", { name: "Current", exact: true }).click()
    await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
    try {
      await mongoose.connection.db!.collection("private_exam_applications").updateOne(
        { owner: process.env.SHOURYA_TEST_ADMIN, "fields.name": "Fixture Defence Intake" },
        { $set: { "fields.attempted": 42, "fields.score": -1.5, "fields.passwordManager": "Fixture vault reference" } },
      )
    } finally { await mongoose.disconnect() }
    await owner.reload()
    await owner.getByRole("button", { name: "Fixture Defence Intake", exact: true }).first().click()
    await expect(dialog.getByRole("textbox")).toHaveCount(0)
    await dialog.getByRole("button", { name: "Edit Details" }).click()
    await dialog.getByLabel("Exam status").selectOption("Completed")
    await expect(dialog.getByLabel("Questions attempted")).toHaveCount(0)
    await dialog.getByLabel("Final result").selectOption("Other")
    await dialog.getByLabel("Outcome description").fill("Interview scheduled")
    await dialog.getByLabel("Supporting documents (Google Drive URL)").fill("https://drive.google.com/drive/folders/fictional-reference")
    await dialog.getByRole("button", { name: "Save application" }).click()
    await expect(dialog.getByText("Interview scheduled")).toBeVisible()
    await dialog.getByRole("button", { name: "Close", exact: true }).click()
    const csv = await owner.request.get("/dashboard/applications/export")
    expect(csv.ok()).toBe(true)
    const body = await csv.text()
    expect(body).toContain("'=Fixture government")
    expect(body).toContain("-1.5")
    expect(body).toContain("Interview scheduled")
    expect(body).not.toMatch(/fictional-reference|Fixture vault reference|password|login portal/i)
    await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
    try {
      const db = mongoose.connection.db!
      const records = await db.collection("private_exam_applications").find({ owner: process.env.SHOURYA_TEST_ADMIN }).toArray()
      expect(records).toHaveLength(2)
      expect(JSON.stringify(records)).not.toMatch(/"password"|"loginId"/)
      expect(await db.collection("preparations").countDocuments({ name: "Fixture Defence Intake" })).toBe(0)
    } finally { await mongoose.disconnect() }
    for (const [id, password] of [[process.env.SHOURYA_TEST_STUDENT!, true], [process.env.SHOURYA_TEST_SECOND_ADMIN!, false], [process.env.SHOURYA_TEST_IMPERSONATOR!, true]] as const) {
      const visitor = await open(id, password)
      await visitor.goto("/dashboard")
      await expect(visitor.getByRole("link", { name: "Exam Applications" })).toBeVisible()
      for (const path of ["/api/private-applications?owner=" + process.env.SHOURYA_TEST_ADMIN, "/dashboard/applications/export", "/dashboard/applications"]) {
        const denied = await visitor.request.get(path)
        expect(denied.status()).toBe(200)
        expect(await denied.text()).not.toMatch(/Fixture Defence Intake|fictional-reference/)
      }
      await visitor.context().close()
    }
    await owner.goto("/")
    await expect(owner.locator("body")).not.toContainText("Fixture Defence Intake")
    await expect(owner.locator("body")).not.toContainText("Exam Applications")
    await owner.goto("/dashboard/applications")
    for (const colorScheme of ["light", "dark"] as const) {
      await owner.emulateMedia({ colorScheme, reducedMotion: "reduce" })
      for (const [width, height] of sizes) {
        await owner.setViewportSize({ width, height })
        await expect(owner.locator("html")).toHaveClass(new RegExp(colorScheme))
        await capture(owner, "after", "tracker-" + width + "-" + colorScheme)
        await owner.getByRole("button", { name: "New application" }).click()
        const editor = owner.getByRole("dialog")
        await expect(editor.getByLabel("Application date")).toHaveAttribute("type", "date")
        await expect(editor.getByLabel("Expected SSB month")).toHaveAttribute("type", "month")
        await expect(editor.getByRole("button", { name: "Save application" })).toBeInViewport()
        await capture(owner, "after", "entry-" + width + "-" + colorScheme)
        await editor.getByRole("button", { name: "Cancel" }).click()
      }
    }
    await owner.getByRole("button", { name: "Fixture Defence Intake", exact: true }).filter({ visible: true }).click()
    await dialog.getByRole("button", { name: "Archive", exact: true }).click()
    await dialog.getByRole("button", { name: "Confirm archive" }).click()
    await expect(dialog).toHaveCount(0)
    await owner.getByRole("button", { name: "Archived", exact: true }).click()
    await owner.getByRole("button", { name: "Fixture Defence Intake", exact: true }).filter({ visible: true }).click()
    await dialog.getByRole("button", { name: "Restore", exact: true }).click()
    await dialog.getByRole("button", { name: "Confirm restore" }).click()
    await expect(dialog).toHaveCount(0)
    await owner.getByRole("button", { name: "Current", exact: true }).click()
    await owner.getByRole("button", { name: "Fixture Defence Intake", exact: true }).filter({ visible: true }).click()
    await dialog.getByRole("button", { name: "Archive", exact: true }).click()
    await dialog.getByRole("button", { name: "Confirm archive" }).click()
    await expect(dialog).toHaveCount(0)
    await owner.getByRole("button", { name: "Archived", exact: true }).click()
    await owner.getByRole("button", { name: "Fixture Defence Intake", exact: true }).filter({ visible: true }).click()
    await dialog.getByRole("button", { name: "Permanently delete" }).click()
    await dialog.getByRole("button", { name: "Confirm permanent deletion" }).click()
    await expect(owner.getByText("No matching applications")).toBeVisible()
  } finally {
    await owner.context().close()
    if (process.env.SHOURYA_RECORD_MOTION === "1") await owner.video()?.saveAs("visual-review/phase-3.3/application-workflow.webm")
  }
})




