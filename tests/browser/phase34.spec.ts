import { expect, test, type Browser, type Page } from "@playwright/test"
import { encode } from "next-auth/jwt"
import mongoose from "mongoose"
import { randomUUID } from "node:crypto"

const isolated = process.env.SHOURYA_E2E === "isolated-phase2" &&
  /^mongodb:\/\/127\.0\.0\.1:\d+\/shourya$/.test(process.env.MONGODB_URI ?? "")
test.skip(!isolated, "Requires the isolated Shourya database.")
const applications = "/dashboard/applications"

async function open(browser: Browser, baseURL: string, accountId: string, google = false) {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" })
  const token = await encode({
    secret: process.env.AUTH_SECRET!, salt: "authjs.session-token",
    token: { accountId, accountVersion: 0, ...(google ? { googleAuthenticatedAt: Date.now() } : {}) },
  })
  await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL }])
  return context.newPage()
}

test("applications stay in insertion order through concurrent adds, stars and archive restore", async ({ browser, baseURL }) => {
  test.setTimeout(120_000)
  const owner = process.env.SHOURYA_TEST_OTHER!
  await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
  const records = mongoose.connection.db!.collection("private_exam_applications")
  const legacyNames = Array.from({ length: 15 }, (_, i) => "Fixture application " + (i + 1))
  await records.insertMany(legacyNames.map((name, i) => ({
    owner, id: randomUUID(), archived: false, revision: 1,
    createdAt: new Date(2020, 0, i + 1),
    fields: { name, role: "", category: "Defence", status: "Live", examStatus: "Pending", result: "Awaiting Result", applied: "2025-01-01", examDate: "", examMonth: "", fees: null },
  })))
  const page = await open(browser, baseURL!, owner)
  const concurrent = await open(browser, baseURL!, owner)
  const rows = page.locator(".application-table tbody tr")
  const names = () => rows.locator('th[data-col="name"]').allTextContents()
  const dialog = page.getByRole("dialog")
  const take = (name: string) => page.screenshot({ path: "visual-review/phase-3.4/" + name + ".png", animations: "disabled", caret: "initial", style: "nextjs-portal{display:none!important}" })
  try {
    await Promise.all([page.goto(applications), concurrent.goto(applications)])
    expect(await names()).toEqual(legacyNames)
    expect(await page.locator(".application-table-scroll").evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThan(2)
    await rows.last().scrollIntoViewIfNeeded()
    await expect(rows.last()).toBeInViewport()
    await take("application-table-long")
    const add = async (target: Page, name: string) => {
      await target.getByRole("button", { name: "New application" }).click()
      const modal = target.getByRole("dialog")
      await modal.getByLabel("Examination name").fill(name)
      await expect(modal).toHaveCSS("overflow-y", "hidden")
      await expect(modal.locator("fieldset")).toHaveCSS("overflow-y", "auto")
      await modal.getByRole("button", { name: "Save application" }).click()
      await expect(modal.getByRole("button", { name: "Edit Details" })).toBeVisible()
    }
    await Promise.all([add(page, "Fixture concurrent A"), add(concurrent, "Fixture concurrent B")])
    await page.reload()
    await expect(rows).toHaveCount(17)
    expect((await names()).slice(0, 15)).toEqual(legacyNames)
    expect(new Set((await names()).slice(15))).toEqual(new Set(["Fixture concurrent A", "Fixture concurrent B"]))
    const finalOrder = await names()
    const inserts = await records.find({ owner, position: { $exists: true } }).sort({ position: 1 }).toArray()
    expect(inserts.map(row => row.position)).toEqual([1, 2])
    await page.getByRole("button", { name: "Star Fixture application 2", exact: true }).filter({ visible: true }).click()
    await expect(page.getByRole("button", { name: "Unstar Fixture application 2", exact: true }).filter({ visible: true })).toBeVisible()
    expect(await names()).toEqual(finalOrder)
    await page.getByRole("button", { name: "Starred", exact: true }).click()
    expect(await names()).toEqual(["Fixture application 2"])
    await rows.first().getByRole("button", { name: "Full details" }).click()
    await dialog.getByRole("button", { name: "Edit Details" }).click()
    await expect(dialog).toHaveCSS("overflow-y", "hidden")
    await dialog.getByLabel("Expected examination date").fill("2099-01-05")
    await dialog.getByRole("button", { name: "Save application" }).click()
    await dialog.getByRole("button", { name: "Archive", exact: true }).click()
    await dialog.getByRole("button", { name: "Confirm archive" }).click()
    await expect(page.getByText("No matching applications")).toBeVisible()
    await page.getByRole("button", { name: "Current", exact: true }).click()
    await expect(rows).toHaveCount(16)
    expect(await rows.locator('[data-col="number"]').allTextContents()).toEqual(Array.from({ length: 16 }, (_, i) => String(i + 1)))
    await page.getByRole("button", { name: "Archived", exact: true }).click()
    await rows.first().getByRole("button", { name: "Full details" }).click()
    await dialog.getByRole("button", { name: "Restore", exact: true }).click()
    await dialog.getByRole("button", { name: "Confirm restore" }).click()
    await page.getByRole("button", { name: "Current", exact: true }).click()
    await expect(rows).toHaveCount(17)
    expect(await names()).toEqual(finalOrder)
    await page.setViewportSize({ width: 768, height: 1024 })
    await expect.poll(() => page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(768)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" })
    await page.locator(".application-mobile-list article").last().scrollIntoViewIfNeeded()
    await expect(page.locator(".application-mobile-list article").last()).toBeInViewport()
    await take("application-mobile")
  } finally {
    await Promise.all([page.context().close(), concurrent.context().close()])
    await mongoose.disconnect()
  }
})

test("fresh Google proof enrolls a unique username and password on the existing account", async ({ browser, baseURL }) => {
  test.setTimeout(120_000)
  await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
  const db = mongoose.connection.db!
  const owners = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()]
  const emails = ["phase34-a@example.test", "phase34-b@example.test"]
  await db.collection("users").insertMany(owners.map((_id, i) => ({
    _id, googleId: "fixture-google-34-" + i, email: emails[i], normalizedEmail: emails[i],
    authMethod: "google", emailVerifiedAt: new Date(), name: "Credential fixture", role: "USER",
    preferences: { timezone: "Asia/Kolkata", theme: "system" },
  })))
  const a = await open(browser, baseURL!, String(owners[0]), true)
  const b = await open(browser, baseURL!, String(owners[1]), true)
  const old = await open(browser, baseURL!, String(owners[0]))
  const pass = "fixture only password 34"
  const changed = "fixture only changed password 34"
  async function claim(page: Page, username: string) {
    await page.goto("/dashboard/settings")
    await page.getByLabel("Username", { exact: true }).fill(username)
    await page.getByLabel("Set password", { exact: true }).fill(pass)
    await page.getByLabel("Confirm password", { exact: true }).fill(pass)
    await page.getByRole("button", { name: "Save sign-in settings" }).click()
  }
  async function login(page: Page, id: string, value: string) {
    await page.goto("/login")
    await page.getByLabel("Username or email").fill(id)
    await page.getByLabel("Password", { exact: true }).fill(value)
    await page.getByRole("button", { name: "Sign in", exact: true }).click()
  }
  try {
    await claim(old, "stale-proof")
    await expect(old.getByText("Verify with Google before setting a username or password.")).toBeVisible()
    await Promise.all([claim(a, "phase34-race"), claim(b, "PHASE34-RACE")])
    await expect.poll(() => db.collection("users").countDocuments({ username: "phase34-race" })).toBe(1)
    const winner = await db.collection("users").findOne({ username: "phase34-race" })
    const first = winner?._id.equals(owners[0])
    const page = first ? a : b
    const rejected = first ? b : a
    await expect(rejected.getByText(/username is unavailable/)).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
    await login(page, "phase34-race", pass)
    await expect(page).toHaveURL(/\/dashboard$/)
    expect((await (await page.request.get("/api/auth/session")).json()).accountId).toBe(String(winner?._id))
    await page.goto("/dashboard/settings")
    await page.getByLabel("Current password").fill(pass)
    await page.getByLabel("New password").fill(changed)
    await page.getByLabel("Confirm password").fill(changed)
    await page.getByRole("button", { name: "Save sign-in settings" }).click()
    await expect(page).toHaveURL(/\/login/)
    await login(page, emails[first ? 0 : 1], pass)
    await expect(page).toHaveURL(/\/login/)
    await login(page, emails[first ? 0 : 1], changed)
    await expect(page).toHaveURL(/\/dashboard$/)
    expect((await (await page.request.get("/api/auth/session")).json()).accountId).toBe(String(winner?._id))
    expect((await db.collection("users").findOne({ _id: winner?._id }))?.sessionVersion).toBe(2)
    const stale = await open(browser, baseURL!, String(winner?._id), true)
    try {
      await stale.goto("/dashboard/settings")
      await expect(stale).toHaveURL(/\/login/)
    } finally { await stale.context().close() }
    const loser = first ? 1 : 0
    await db.collection("users").insertOne({
      googleId: "fixture-independent-conflict", email: emails[loser].toUpperCase(), authMethod: "password",
      name: "Independent fixture", role: "USER",
    })
    await claim(rejected, "independent-conflict")
    await expect(rejected.getByText(/independent account conflicts/)).toBeVisible()
  } finally {
    await Promise.all([a.context().close(), b.context().close(), old.context().close()])
    await mongoose.disconnect()
  }
})

test("target controls stay aligned and historical records stay behind the period boundary", async ({ browser, baseURL }) => {
  test.setTimeout(90_000)
  const owner = process.env.SHOURYA_TEST_OTHER!
  await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
  const db = mongoose.connection.db!
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
  const historical = date.slice(0, 4) + "-01-01"
  await db.collection("users").updateOne({ _id: new mongoose.Types.ObjectId(owner) }, { $set: { preparationStartDate: date } })
  await db.collection("preparations").insertMany(["Fixture target one", "Fixture target two", "Fixture previous activity"].map((name, index) => {
    const id = new mongoose.Types.ObjectId().toString()
    const day = index === 2 ? historical : date
    return { owner, id, key: id, name, day, kind: "objective", scope: "", chapter: "", order: index, archived: false, revision: 1,
      data: index === 2 ? { percent: 100, completedDay: day } : { percent: 0 } }
  }))
  const recording = process.env.SHOURYA_RECORD_MOTION === "1"
  const context = await browser.newContext({
    baseURL, viewport: { width: 1440, height: 900 }, colorScheme: "light", reducedMotion: "reduce",
    ...(recording ? { recordVideo: { dir: "test-results/phase34-motion", size: { width: 1440, height: 900 } } } : {}),
  })
  const token = await encode({
    secret: process.env.AUTH_SECRET!, salt: "authjs.session-token", token: { accountId: owner, accountVersion: 0 },
  })
  await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
  const page = await context.newPage()
  const capture = (name: string) => page.screenshot({ path: "visual-review/phase-3.4/" + name + ".png", animations: "disabled", caret: "initial", style: "nextjs-portal{display:none!important}" })
  try {
    for (const [path, visual] of [["/dashboard", "overview"], ["/dashboard/planner", "planner"]]) {
      await page.goto(path)
      const first = page.locator(".target-row").filter({ hasText: "Fixture target one" }).getByRole("checkbox")
      const second = page.locator(".target-row").filter({ hasText: "Fixture target two" }).getByRole("checkbox")
      await expect(first).toBeVisible()
      await first.scrollIntoViewIfNeeded()
      await capture(visual + "-pending")
      const target = visual === "overview" ? first : second
      await target.hover()
      await first.scrollIntoViewIfNeeded()
      const fixed = async () => Promise.all([first, second].map(input => input.evaluate(node => {
        const { left, top, width } = node.getBoundingClientRect()
        return [left, top, width]
      })))
      const before = await fixed()
      await target.check()
      await expect(target).toBeChecked()
      await expect(target).toBeEnabled()
      await expect(target).toBeChecked()
      expect(await fixed()).toEqual(before)
      await capture(visual + "-complete")
      await target.uncheck()
      await expect(target).not.toBeChecked()
      await expect(target).toBeEnabled()
      expect(await fixed()).toEqual(before)
    }
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" })
    await page.reload()
    await expect(page.getByText("Fixture target one", { exact: true })).toBeVisible()
    await capture("planner-dark")
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390)
    await capture("planner-mobile-dark")
    const month = historical.slice(0, 7)
    await page.goto("/dashboard/journal?month=" + month + "&day=" + historical)
    await expect(page.getByText("Fixture previous activity", { exact: true })).toHaveCount(0)
    await page.getByRole("link", { name: "All history" }).click()
    await expect(page.getByRole("link", { name: "Current preparation period" })).toBeVisible()
    await expect(page.getByText("Fixture previous activity", { exact: true })).toBeVisible()
  } finally {
    const video = page.video()
    await context.close()
    if (recording) await video?.saveAs("visual-review/phase-3.4/target-completion.webm")
    await mongoose.disconnect()
  }
})
