import { expect, test, type Page } from "@playwright/test"
import { encode } from "next-auth/jwt"
import { execFileSync } from "node:child_process"
import config from "../../src/config/phase21.json"

const isolated = process.env.SHOURYA_E2E === "isolated-phase2" && /^mongodb:\/\/127\.0\.0\.1:\d+\/shourya$/.test(process.env.MONGODB_URI ?? "")
test.skip(!isolated, "Run with the isolated preparation fixture.")

async function capture(page: Page, name: string) {
  const { width, height } = page.viewportSize()!
  const theme = await page.locator("html").evaluate(node => node.classList.contains("dark") ? "dark" : "light")
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, 0))
    expect(await page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({ path: `visual-review/phase-2.2-after/${width}x${height}/${theme}/${name}.png`, fullPage: true, caret: "initial", timeout: 5000, style: "nextjs-portal{display:none!important}" })
  }).toPass({ timeout: 12000 })
}

test("initialized catalogue and authenticated target workflow", async ({ browser, baseURL }) => {
  test.setTimeout(300000)
  const run = (mode: string) => execFileSync(process.execPath, ["scripts/initialize-phase21.mjs", mode], { encoding: "utf8" })
  expect(run("--preview")).toContain('"chapter": 83')
  expect(run("--apply")).toContain('"archivedMatches":0')
  expect(run("--apply")).toContain('"plannedInserts": {}')
  expect(run("--verify")).toContain('"shared":2')

  async function account(id: string, admin = false) {
    const browserContext = await browser.newContext({ baseURL, reducedMotion: "reduce" })
    const token = await encode({ token: { accountId: id, ...(admin ? {} : { accountVersion: 0 }) }, secret: process.env.AUTH_SECRET!, salt: "authjs.session-token" })
    await browserContext.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
    const page = await browserContext.newPage()
    page.setDefaultTimeout(12000)
    await page.setViewportSize({ width: 1280, height: 800 })
    return page
  }
  const learner = await account(process.env.SHOURYA_TEST_STUDENT!)
  const other = await account(process.env.SHOURYA_TEST_OTHER!)
  const admin = await account(process.env.SHOURYA_TEST_ADMIN!, true)
  expect((await other.goto("/admin"))?.status()).toBe(404)
  await learner.goto("/dashboard/exams")
  await expect(learner.locator(".target-exam[data-active=true]")).toContainText("AFCAT")
  await learner.getByLabel("CDS option").selectOption({ label: "OTA" })
  await learner.getByRole("button", { name: "Select CDS" }).click()
  await expect(learner.locator(".target-exam[data-active=true]")).toContainText("CDS")
  await learner.reload()
  await expect(learner.locator(".target-exam[data-active=true]")).toContainText("CDS")
  await learner.goto("/dashboard/planner")
  await expect(learner.getByRole("button", { name: "Reasoning", exact: true })).toHaveCount(0)
  await expect(learner.getByRole("button", { name: "Mathematics", exact: true })).toHaveCount(0)
  await expect(learner.getByRole("button", { name: "General Knowledge", exact: true })).toBeVisible()
  await learner.goto("/dashboard/exams")
  await learner.getByRole("button", { name: "Select AFCAT" }).click()
  await expect(learner.locator(".target-exam[data-active=true]")).toContainText("AFCAT")

  await learner.goto("/dashboard/syllabus")
  for (const subject of config.subjects) {
    const group = learner.locator(".target-syllabus").filter({ has: learner.locator("summary strong", { hasText: subject.name }) })
    const chapters = subject.chapters.filter(chapter => chapter !== "Elementary Geometry")
    await expect(group.getByText(new RegExp("/ " + chapters.length + " chapters"))).toBeVisible()
    await group.locator("summary").click()
    for (const chapter of chapters) await expect(group.getByRole("link", { name: chapter + " Not started", exact: true })).toHaveCount(1)
  }
  const blood = await learner.getByRole("link", { name: /^Blood Relation/ }).getAttribute("href")
  const percentage = await learner.getByRole("link", { name: /^Percentage/ }).getAttribute("href")
  await learner.goto("/dashboard/planner")
  const builder = learner.locator("#add-targets")
  const initialTargets = await learner.locator(".target-row").count()
  const initiallyCompleted = await learner.locator(".target-row input[type=checkbox]:checked").count()
  async function add(chapter: string, activities: string[], subject: string) {
    await builder.getByRole("button", { name: subject, exact: true }).click()
    await builder.getByLabel("Find a chapter").fill(chapter)
    await builder.getByRole("button", { name: new RegExp("^" + chapter + " ") }).first().click()
    for (const activity of activities) await builder.getByRole("checkbox", { name: activity, exact: true }).check()
    await builder.getByRole("button", { name: "Add to today's targets" }).click()
    await expect(builder.getByRole("status")).toHaveText("Targets saved.")
  }
  const names = config.activities.slice(0, 3).map(row => row[1])
  await add("Blood Relation", names, "Reasoning")
  await add("Blood Relation", names, "Reasoning")
  const targets = learner.locator(".target-group").filter({ has: learner.getByRole("link", { name: "Blood Relation", exact: true }) }).locator(".target-row")
  await expect(targets).toHaveCount(3)
  await expect(targets.getByRole("link", { name: "Watch video" })).toHaveAttribute("href", config.reasoningLinks[0][3])
  await expect(targets.getByRole("link", { name: "Open notes" })).toHaveCount(2)
  for (const notes of await targets.getByRole("link", { name: "Open notes" }).all()) await expect(notes).toHaveAttribute("href", config.reasoningLinks[1][3])
  await capture(learner, "workflow-targets-added")
  const lecture = targets.filter({ has: learner.getByRole("heading", { name: names[0], exact: true }) })
  await lecture.getByRole("checkbox").click()
  await expect(lecture.getByRole("status")).toHaveText("Saved.")
  await expect(lecture.getByRole("checkbox")).toBeChecked()
  await capture(learner, "workflow-target-completed")
  await learner.goto(blood!)
  await expect(learner.getByText("12% prepared")).toBeVisible()
  await learner.goto("/dashboard/planner")
  await lecture.getByRole("checkbox").click()
  await expect(lecture.getByRole("status")).toHaveText("Saved.")
  await expect(lecture.getByRole("checkbox")).not.toBeChecked()
  await learner.goto(blood!)
  await expect(learner.getByText("0% prepared")).toBeVisible()
  await learner.goto("/dashboard/planner")
  await lecture.getByRole("checkbox").click()
  await expect(lecture.getByRole("status")).toHaveText("Saved.")
  await add("Profit and Loss", names.slice(0, 2), "Mathematics")
  const profitTargets = learner.locator(".target-group").filter({ has: learner.getByRole("link", { name: "Profit and Loss", exact: true }) }).locator(".target-row")
  await expect(profitTargets.getByText("Resource not configured")).toHaveCount(2)
  const profitLecture = profitTargets.filter({ has: learner.getByRole("heading", { name: names[0], exact: true }) })
  await profitLecture.getByRole("checkbox").click()
  await expect(profitLecture.getByRole("status")).toHaveText("Saved.")
  await learner.reload()
  await expect(learner.locator(".target-list .prep-heading strong")).toContainText((initiallyCompleted + 2) + " / " + (initialTargets + 5) + " complete")
  await other.goto("/dashboard/planner")
  await expect(other.locator(".target-row")).toHaveCount(0)

  await admin.goto("/admin?section=chapters")
  await admin.getByRole("navigation", { name: "Subjects", exact: true }).getByRole("link", { name: "Mathematics", exact: true }).click()
  await admin.getByRole("button", { name: "Edit Mixture and Alligation" }).click()
  const dialog = admin.getByRole("dialog")
  await expect(dialog.getByLabel("Chapter name")).toHaveValue("Mixture and Alligation")
  await expect(dialog.getByLabel("Order", { exact: true })).toHaveCount(0)
  await expect(dialog.getByText("Checklist override")).toHaveCount(0)
  await expect(dialog.getByLabel("AFCAT", { exact: true })).toBeChecked()
  await expect(dialog.getByLabel("CDS", { exact: true })).toBeChecked()
  await dialog.getByRole("button", { name: "Close", exact: true }).click()
  const handle = admin.getByRole("button", { name: "Reorder Mixture and Alligation" })
  await handle.focus()
  await admin.keyboard.press("Space")
  await expect(admin.locator('[data-dragging="true"]')).toBeVisible()
  await admin.keyboard.press("ArrowDown")
  await expect(admin.locator('[data-over="true"]')).toContainText("Time and Work")
  await admin.keyboard.press("Space")
  await expect(admin.getByText("Chapter order saved.", { exact: true })).toBeVisible()
  await admin.reload()
  await expect(admin.locator(".chapter-title").first()).toHaveText("Time and Work")
  await admin.getByRole("button", { name: "Edit Percentage" }).click()
  const links = [["YouTube video", "https://youtu.be/1JNqca0vXNc"], ["Notes", "https://example.test/percentage-notes"]]
  await dialog.getByLabel("YouTube lecture URL").fill(links[0][1])
  await dialog.getByLabel("Expected AFCAT questions").fill("3")
  await dialog.getByText("Additional resources", { exact: true }).click()
  await dialog.getByLabel("Google Drive notes URL").fill(links[1][1])
  await dialog.getByRole("button", { name: "Save chapter" }).click()
  await expect(dialog).toHaveCount(0)
  await learner.goto(percentage!)
  await expect(learner.getByRole("link", { name: "Notes", exact: true })).toHaveAttribute("href", links[1][1])
  await learner.goto("/dashboard/planner")
  await add("Percentage", names.slice(0, 2), "Mathematics")
  await expect(learner.locator(".target-group").filter({ has: learner.getByRole("link", { name: "Percentage", exact: true }) }).locator(".target-row").getByRole("link", { name: "Open notes" })).toHaveAttribute("href", links[1][1])
  expect(run("--apply")).toContain('"plannedInserts": {}')
  await learner.goto(blood!)
  await expect(learner.getByText("12% prepared")).toBeVisible()

  await learner.goto("/dashboard/planner")
  await add("Percentage", config.activities.map(row => row[1]), "Mathematics")
  const percentageGroup = learner.locator(".target-group").filter({ has: learner.getByRole("link", { name: "Percentage", exact: true }) })
  await expect(percentageGroup.getByRole("checkbox")).toHaveCount(8)
  for (const row of await percentageGroup.locator(".target-row").all()) {
    await row.getByRole("checkbox").check()
    await expect(row.getByRole("status")).toHaveText("Saved.")
  }
  await learner.goto("/dashboard/analytics")
  await expect(learner.locator(".phase-metrics").getByText("9", { exact: true })).toBeVisible()
  await learner.goto("/dashboard/planner")
  await percentageGroup.getByRole("checkbox").last().uncheck()
  await expect(percentageGroup.locator(".target-row").last().getByRole("status")).toHaveText("Saved.")
  await expect(percentageGroup.getByRole("checkbox").last()).not.toBeChecked()
  await learner.goto("/dashboard/analytics")
  await expect(learner.locator(".phase-metrics").getByText("0", { exact: true }).first()).toBeVisible()

})

test("preparation workspaces fit all requested viewports in both themes", async ({ browser, baseURL }) => {
  test.setTimeout(480000)
  execFileSync(process.execPath, ["scripts/initialize-phase21.mjs", "--apply"])
  async function open(id: string, admin = false) {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce" })
    const token = await encode({ token: { accountId: id, ...(admin ? {} : { accountVersion: 0 }) }, secret: process.env.AUTH_SECRET!, salt: "authjs.session-token" })
    await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
    return context.newPage()
  }
  const learner = await open(process.env.SHOURYA_TEST_STUDENT!)
  const admin = await open(process.env.SHOURYA_TEST_ADMIN!, true)
  for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
    for (const colorScheme of ["light", "dark"] as const) {
      for (const page of [learner, admin]) {
        await page.setViewportSize({ width, height })
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
      }
      for (const [name, route] of [
        ["overview", "/dashboard"], ["examinations", "/dashboard/exams"], ["syllabus", "/dashboard/syllabus"],
        ["planner", "/dashboard/planner"], ["progress", "/dashboard/analytics"],
      ]) {
        await learner.goto(route)
        await expect(learner.locator("main h1")).toBeVisible()
        await expect(learner.locator("html")).toHaveClass(new RegExp(colorScheme))
        await capture(learner, name)
      }
      const builder = learner.locator("#add-targets")
      await learner.goto("/dashboard/planner")
      await builder.getByRole("button", { name: "Reasoning", exact: true }).click()
      await builder.getByRole("button", { name: /^Blood Relation / }).click()
      await capture(learner, "activity-selection-and-targets")
      await admin.goto("/admin?section=chapters")
      await capture(admin, "admin-chapters")
      await admin.getByRole("button", { name: "Edit Mixture and Alligation" }).click()
      await expect(admin.getByRole("dialog")).toBeVisible()
      await capture(admin, "chapter-editor")
      await admin.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click()
    }
  }
  await Promise.all([learner.context().close(), admin.context().close()])
})

test("live pointer reordering and learner motion review", async ({ browser, baseURL }) => {
  test.setTimeout(120000)
  execFileSync(process.execPath, ["scripts/initialize-phase21.mjs", "--apply"])
  const record = process.env.SHOURYA_RECORD_MOTION === "1"
  async function open(id: string, admin = false) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 800 }, reducedMotion: "no-preference", ...(record ? {
      recordVideo: { dir: "test-results/phase-2.2-video", size: { width: 1280, height: 800 } },
    } : {}) })
    const token = await encode({ token: { accountId: id, ...(admin ? {} : { accountVersion: 0 }) }, secret: process.env.AUTH_SECRET!, salt: "authjs.session-token" })
    await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
    return context.newPage()
  }
  async function finish(page: Page, name: string) {
    await page.context().close()
    if (record) await page.video()?.saveAs("visual-review/phase-2.2-motion/" + name + ".webm")
  }
  const admin = await open(process.env.SHOURYA_TEST_ADMIN!, true)
  const learner = await open(process.env.SHOURYA_TEST_OTHER!)
  const stale = await open(process.env.SHOURYA_TEST_ADMIN!, true)
  try {
    await Promise.all([admin.goto("/admin?section=chapters"), stale.goto("/admin?section=chapters")])
    const first = admin.locator(".chapter-grip").first()
    const firstName = await admin.locator(".chapter-title").first().innerText()
    const secondName = await admin.locator(".chapter-title").nth(1).innerText()
    const box = (await first.boundingBox())!
    const destination = (await admin.locator(".chapter-grip").nth(1).boundingBox())!
    await admin.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await admin.mouse.down()
    await admin.mouse.move(destination.x + destination.width / 2, destination.y + destination.height / 2 + 12, { steps: 16 })
    await expect(admin.locator('[data-dragging="true"]')).toBeVisible()
    await admin.mouse.up()
    await expect(admin.getByText("Chapter order saved.")).toBeVisible()
    await expect(admin.locator(".chapter-title").first()).toHaveText(secondName)
    await stale.locator(".chapter-grip").first().focus()
    await stale.keyboard.press("Space")
    await expect(stale.locator('[data-dragging="true"]')).toBeVisible()
    await stale.keyboard.press("ArrowDown")
    await expect(stale.locator('[data-over="true"]')).toContainText(secondName)
    await stale.keyboard.press("Space")
    await expect(stale.getByText("The order changed in another window. Reload to reorder it.")).toBeVisible()
    await expect(stale.locator(".chapter-title").first()).toHaveText(secondName)
    await admin.getByRole("button", { name: "Edit " + firstName }).click()
    await expect(admin.getByRole("dialog")).toBeVisible()
    await admin.keyboard.press("Escape")
    await expect(admin.getByRole("button", { name: "Edit " + firstName })).toBeFocused()
    await admin.getByLabel("Find a chapter").fill(firstName)
    await expect(admin.getByRole("button", { name: "Reorder " + firstName })).toBeDisabled()

    await learner.goto("/dashboard/exams")
    await learner.locator(".target-exam").first().hover()
    await expect.poll(async () => learner.locator(".target-exam img").first().evaluate(node => getComputedStyle(node).transform)).not.toBe("none")
    await learner.getByRole("button", { name: "Select CDS" }).click()
    await expect(learner.locator('.target-exam[data-active="true"]')).toContainText("CDS")
    await learner.goto("/dashboard/planner")
    await learner.getByRole("button", { name: "English", exact: true }).click()
    await learner.getByRole("button", { name: /^Reading Comprehension / }).click()
    const builder = learner.locator("#add-targets")
    await builder.getByRole("checkbox", { name: "Revise notes" }).check()
    await builder.getByRole("button", { name: "Add to today's targets" }).click()
    await expect(builder.getByRole("status")).toHaveText("Targets saved.")
    const target = learner.locator(".target-row").filter({ hasText: "Revise notes" }).first()
    await target.getByRole("checkbox").check()
    await expect(target.getByRole("status")).toHaveText("Saved.")
    await learner.goto("/dashboard/analytics")
    await learner.getByRole("button", { name: "30 days" }).click()
    await expect(learner.getByRole("button", { name: "30 days" })).toHaveAttribute("aria-pressed", "true")
    await expect(learner.getByText("1 of 1 targets complete")).toBeVisible()
    await learner.emulateMedia({ reducedMotion: "reduce" })
    await learner.goto("/dashboard/exams")
    await learner.locator(".target-exam").first().hover()
    await expect.poll(async () => learner.locator(".target-exam img").first().evaluate(node => getComputedStyle(node).transform)).toBe("none")
  } finally {
    await Promise.all([finish(admin, "chapter-order-and-edit"), finish(learner, "exam-planner-and-progress"), stale.context().close()])
  }
})







