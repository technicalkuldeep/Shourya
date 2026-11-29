import { expect, test, type Page, type Locator } from "@playwright/test"
import { encode } from "next-auth/jwt"
import mongoose from "mongoose"

const isolated = process.env.SHOURYA_E2E === "isolated-phase2" && /^http:\/\/localhost:\d+$/.test(process.env.SHOURYA_TEST_URL ?? "")
test.skip(!isolated, "Run through scripts/test-preparation.mjs with an isolated MongoDB instance.")

async function screenshot(page: Page, name: string) {
  const viewport = page.viewportSize()!
  await expect(async () => {
    const theme = await page.locator("html").evaluate(element => {
      window.scrollTo({ top: 0, behavior: "instant" })
      return element.classList.contains("dark") ? "dark" : "light"
    })
    await page.screenshot({ path: `visual-review/phase-2.1/before/${viewport.width}x${viewport.height}/${theme}/${name}.png`, fullPage: true, caret: "initial", timeout: 5000, style: "nextjs-portal{display:none!important}" })
  }).toPass({ timeout: 12000 })
}

async function save(container: Locator, label: string, message = "Saved.") {
  await container.getByRole("button", { name: label, exact: true }).click()
  await expect(container.getByRole("status")).toHaveText(message)
}

test("catalogue, preparation, planning, reporting and isolation on real MongoDB", async ({ browser, baseURL }) => {
  test.setTimeout(480000)
  const adminContext = await browser.newContext({ baseURL, reducedMotion: "reduce" })
  const token = await encode({
    token: { accountId: process.env.SHOURYA_TEST_ADMIN },
    secret: process.env.AUTH_SECRET!, salt: "authjs.session-token",
  })
  await adminContext.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
  const admin = await adminContext.newPage()
  admin.setDefaultTimeout(12000)
  admin.setDefaultNavigationTimeout(60000)
  await admin.goto("/admin")
  await expect(admin.getByRole("heading", { name: "Administration", exact: true })).toBeVisible()
  await screenshot(admin, "admin")

  async function create(kind: string, name: string, configure?: (editor: Locator) => Promise<void>) {
    await admin.goto("/admin?section=" + kind)
    await admin.locator("summary").filter({ hasText: /^Create record$/ }).click()
    const editor = admin.locator("details").filter({ hasText: "Create record" }).locator("form")
    await editor.getByLabel("Name", { exact: true }).fill(name)
    if (configure) await configure(editor)
    await save(editor, "Create record")
    await expect(admin.locator("summary").filter({ hasText: name })).toBeVisible()
  }

  await create("exam", "Fixture examination", editor => editor.getByLabel("Cover photo").selectOption("garuda").then(() => {}))
  await create("subject", "Fixture mathematics")
  await create("category", "Fixture arithmetic", editor => editor.locator('select[name="subject"]').selectOption({ label: "Fixture mathematics" }).then(() => {}))
  await create("illustration", "Fixture triangle", async editor => {
    await editor.getByLabel("Built-in illustration").selectOption("triangle")
    await editor.getByLabel("Alternative text").fill("Glass triangle")
  })
  await screenshot(admin, "illustrations")
  await create("template", "Fixture template", editor => editor.getByLabel("Activities").fill("Watch lecture | binary | 30 | 1 | required\nPractice | questions | 70 | 10 | required"))
  await screenshot(admin, "templates")
  await admin.goto("/admin?section=import")
  const importer = admin.locator("main form")
  for (const [field, option] of [["subject", "Fixture mathematics"], ["category", "Fixture arithmetic"], ["template", "Fixture template"], ["illustration", "Fixture triangle"], ["exam", "Fixture examination"]]) {
    await importer.locator('select[name="' + field + '"]').selectOption({ label: option })
  }
  await importer.getByLabel("Chapter names, one per line").fill("Foundation lesson\nSecond lesson\nFoundation lesson")
  await screenshot(admin, "bulk-import")
  await save(importer, "Import chapters", "2 chapters created. 1 duplicates skipped.")
  await admin.goto("/admin?section=chapter")
  await screenshot(admin, "chapters")

  const learnerContext = await browser.newContext({ baseURL, reducedMotion: "reduce" })
  const learner = await learnerContext.newPage()
  learner.setDefaultTimeout(12000)
  learner.setDefaultNavigationTimeout(60000)
  await learner.goto("/login")
  await learner.getByLabel("Username or email").fill("learner")
  await learner.getByLabel("Password", { exact: true }).fill(process.env.SHOURYA_TEST_PASSWORD!)
  await learner.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(learner).toHaveURL(/\/dashboard$/, { timeout: 25000 })
  await learner.goto("/dashboard/exams?advanced=1")
  const profile = learner.locator("main form")
  await profile.getByLabel("Examinations and variants").selectOption({ label: "Fixture examination" })
  await profile.getByLabel("Daily target in minutes").fill("45")
  await save(profile, "Save study preferences")
  await learner.goto("/dashboard/syllabus?view=grid")
  await screenshot(learner, "syllabus")
  const chapterLink = learner.getByRole("link", { name: /Foundation lesson/ })
  const chapterUrl = (await chapterLink.getAttribute("href"))!
  await learner.goto(chapterUrl)
  const chapterId = chapterUrl.split("/").pop()!
  await screenshot(learner, "chapter")

  await learner.goto(chapterUrl + "?view=resources")
  await learner.locator("summary").filter({ hasText: /^Add a personal resource$/ }).click()
  const resource = learner.locator("details").filter({ hasText: "Add a personal resource" }).locator("form")
  await resource.getByLabel("Title").fill("Fixture lecture")
  await resource.getByLabel("HTTPS link").fill("https://youtu.be/dQw4w9WgXcQ")
  await save(resource, "Add record")
  await save(learner.locator("article").filter({ hasText: "Fixture lecture" }).locator("form").first(), "Mark completed")
  await learner.goto("/dashboard/resources")
  await screenshot(learner, "resources")

  await learner.goto(chapterUrl + "?view=preparation")
  const checklist = learner.locator("main form").first()
  await checklist.getByLabel(/Watch lecture/).selectOption("1")
  await checklist.getByLabel(/Practice/).fill("5")
  await save(checklist, "Save progress")
  await learner.reload()
  await expect(learner.getByText(/65% · In progress/)).toBeVisible()
  await learner.goto("/dashboard/syllabus?advanced=1")
  await expect(learner.getByRole("link", { name: /Fixture mathematics.*33%/ })).toBeVisible()

  await learner.goto("/dashboard/planner?advanced=1")
  await learner.getByText("Add objective", { exact: true }).click()
  const objective = learner.locator("details").filter({ hasText: "Add objective" }).locator("form")
  await objective.getByLabel("Title").fill("Study the foundation")
  await objective.locator('select[name="chapter"]').selectOption({ label: "Foundation lesson" })
  await objective.getByLabel("Planned minutes").fill("30")
  await save(objective, "Add record")
  const duplicateTab = await learnerContext.newPage()
  duplicateTab.setDefaultTimeout(12000)
  duplicateTab.setDefaultNavigationTimeout(60000)
  await duplicateTab.goto("/dashboard/planner?advanced=1")
  await duplicateTab.locator("summary").filter({ hasText: /^Start a session$/ }).click()
  await learner.getByText("Start a session", { exact: true }).click()
  const timer = learner.locator("details").filter({ hasText: "Start a session" }).locator("form")
  await timer.locator('select[name="chapter"]').selectOption({ label: "Foundation lesson" })
  await timer.getByRole("button", { name: "Start timer" }).click()
  await expect(learner.getByLabel("Elapsed study time")).toBeVisible()
  const duplicateForm = duplicateTab.locator("details").filter({ hasText: "Start a session" }).locator("form")
  if (await duplicateTab.getByLabel("Elapsed study time").isVisible()) {
    await expect(duplicateTab.getByRole("button", { name: "Start timer" })).toHaveCount(0)
  } else {
    if (!await duplicateForm.getByRole("button", { name: "Start timer" }).isVisible()) await duplicateTab.locator("summary").filter({ hasText: /^Start a session$/ }).click()
    await save(duplicateForm, "Start timer", "A matching record or active study timer already exists.")
  }
  await duplicateTab.close()
  await learner.reload()
  await expect(learner.getByLabel("Elapsed study time")).toBeVisible()
  await screenshot(learner, "timer")
  for (const [width, height] of [[1280, 800], [768, 1024], [390, 844]]) {
    await learner.setViewportSize({ width, height })
    for (const colorScheme of ["light", "dark"] as const) {
      await learner.emulateMedia({ colorScheme, reducedMotion: "reduce" })
      await expect(learner.locator("html")).toHaveClass(new RegExp(colorScheme))
      await screenshot(learner, "timer")
    }
  }
  await learner.setViewportSize({ width: 1280, height: 720 })
  await learner.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await learner.getByRole("button", { name: "Pause", exact: true }).click()
  await expect(learner.getByRole("button", { name: "Resume", exact: true })).toBeVisible()
  await learner.getByRole("button", { name: "Resume", exact: true }).click()
  await expect(learner.getByRole("button", { name: "Pause", exact: true })).toBeVisible()
  await learner.getByRole("button", { name: "Finish", exact: true }).click()
  await expect(learner.getByLabel("Elapsed study time")).toHaveCount(0)
  const finished = learner.locator("details").filter({ hasText: /^Study session ·/ })
  await finished.locator("summary").click()
  const correction = finished.locator("form")
  await correction.getByLabel("Minutes", { exact: true }).fill("25")
  await correction.getByRole("button", { name: "Save changes", exact: true }).click()
  await expect(learner.getByText(/25 studied min/)).toBeVisible()
  const objectiveDetails = learner.locator("details").filter({ hasText: "Study the foundation" })
  await objectiveDetails.locator("summary").click()
  await objectiveDetails.getByLabel("Progress (%)").fill("100")
  await save(objectiveDetails.locator("form").first(), "Save changes")
  await screenshot(learner, "planner")
  await learner.goto("/dashboard/planner?view=week")
  await screenshot(learner, "calendar")
  await learner.goto("/dashboard/journal?advanced=1")
  await expect(learner.getByRole("heading", { name: "Study session finished" })).toBeVisible()
  await expect(learner.getByRole("heading", { name: "Objective completed" })).toBeVisible()
  await screenshot(learner, "journal")

  await learner.goto(chapterUrl + "?view=practice")
  await learner.getByText("Record practice", { exact: true }).click()
  const practice = learner.locator("details").filter({ hasText: "Record practice" }).locator("form")
  await practice.getByLabel("Title").fill("Fixture question set")
  await practice.getByLabel("Attempted", { exact: true }).fill("10")
  await practice.getByLabel("Correct", { exact: true }).fill("7")
  await practice.getByLabel("Incorrect", { exact: true }).fill("3")
  await save(practice, "Add record")
  await learner.getByText(/Fixture question set · .* · 70% accuracy/).click()
  const edit = learner.locator("details").filter({ hasText: "Fixture question set" }).locator("form").first()
  await edit.getByLabel("Correct", { exact: true }).fill("8")
  await edit.getByLabel("Incorrect", { exact: true }).fill("2")
  await save(edit, "Save changes")
  await learner.goto("/dashboard/analytics?advanced=1")
  await expect(learner.getByText("80%", { exact: true })).toBeVisible()
  await learner.goto("/dashboard?advanced=1")
  await expect(learner.getByText("25 min", { exact: true })).toHaveCount(3)
  await screenshot(learner, "dashboard")

  await admin.goto("/admin?section=chapter")
  const editable = admin.locator("details.prep-disclosure").filter({ has: admin.locator('input[name="id"][value="' + chapterId + '"]') })
  await editable.locator("summary").click()
  await editable.getByLabel("Name", { exact: true }).fill("Renamed foundation")
  await save(editable.locator("form").first(), "Save changes")
  await expect(editable.locator("summary")).toContainText("Renamed foundation")
  const renamed = admin.locator("details").filter({ hasText: "Renamed foundation" })
  if (!await renamed.getByRole("button", { name: "Archive", exact: true }).isVisible()) await renamed.locator("summary").click()
  await save(renamed.locator("form").last(), "Archive")
  await learner.goto(chapterUrl + "?view=preparation")
  await expect(learner.getByText(/65% · In progress/)).toBeVisible()
  await expect(learner.getByText("Archived chapter · history remains available")).toBeVisible()
  if (!await renamed.getByRole("button", { name: "Restore", exact: true }).isVisible()) await renamed.locator("summary").click()
  await save(renamed.locator("form").last(), "Restore")

  const otherContext = await browser.newContext({ baseURL })
  const otherToken = await encode({ token: { accountId: process.env.SHOURYA_TEST_OTHER, accountVersion: 0 }, secret: process.env.AUTH_SECRET!, salt: "authjs.session-token" })
  await otherContext.addCookies([{ name: "authjs.session-token", value: otherToken, url: baseURL! }])
  const other = await otherContext.newPage()
  await other.goto(chapterUrl + "?view=resources")
  await expect(other.getByText("Fixture lecture")).toHaveCount(0)
  await other.goto(chapterUrl + "?view=preparation")
  await expect(other.getByText(/0% · Not started/)).toBeVisible()
  const denied = await other.goto("/admin")
  expect(denied?.status()).toBe(404)

  await admin.goto("/admin?section=template")
  const template = admin.locator("details.prep-disclosure").filter({ hasText: "Fixture template" })
  await template.locator("summary").click()
  await template.getByLabel("Activities").fill("Watch lecture | binary | 90 | 1 | required\nPractice | questions | 10 | 10 | required")
  await save(template.locator("form").first(), "Save changes")
  await expect(template.locator("summary")).toContainText("v2")
  await learner.goto(chapterUrl + "?view=preparation")
  await expect(learner.getByText(/65% · In progress/)).toBeVisible()

  await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
  try {
    const raw = mongoose.connection.db!.collection("preparations")
    expect(await raw.countDocuments({ owner: process.env.SHOURYA_TEST_STUDENT, chapter: chapterId, kind: "progress" })).toBe(1)
    expect(await raw.countDocuments({ owner: process.env.SHOURYA_TEST_OTHER, kind: "progress" })).toBe(0)
  } finally { await mongoose.disconnect() }

  for (const [width, height] of [[1280, 800], [768, 1024], [390, 844]]) {
    for (const colorScheme of ["light", "dark"] as const) {
      for (const [page, paths] of [[admin, [["admin", "/admin"], ["bulk-import", "/admin?section=import"], ["illustrations", "/admin?section=illustration"], ["chapters", "/admin?section=chapter"], ["templates", "/admin?section=template"]]], [learner, [["dashboard", "/dashboard"], ["exams", "/dashboard/exams?advanced=1"], ["syllabus", "/dashboard/syllabus?advanced=1"], ["chapter", chapterUrl], ["resources", "/dashboard/resources"], ["planner", "/dashboard/planner?advanced=1"], ["calendar", "/dashboard/planner?view=week"], ["journal", "/dashboard/journal?advanced=1"], ["analytics", "/dashboard/analytics?advanced=1"]]]] as const) {
        await page.setViewportSize({ width, height })
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
        for (const [name, path] of paths) {
          await page.goto(path)
          await page.locator("main h1, main h2").first().waitFor()
          await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme))
          if (name === "illustrations") await page.locator("summary").filter({ hasText: /^Browse built-in artwork$/ }).click()
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
          await screenshot(page, name)
        }
      }
    }
  }
  await Promise.all([adminContext.close(), learnerContext.close(), otherContext.close()])
})




