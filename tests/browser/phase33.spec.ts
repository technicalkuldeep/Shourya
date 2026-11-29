import { expect, test, type Page, type Request } from "@playwright/test"
import { readFile } from "node:fs/promises"
import { encode } from "next-auth/jwt"
import mongoose from "mongoose"

const isolated = process.env.SHOURYA_E2E === "isolated-phase2" && process.env.SHOURYA_PRIVATE_FIXTURE === "1" &&
  /^mongodb:\/\/127\.0\.0\.1:\d+\/shourya$/.test(process.env.MONGODB_URI ?? "")
const phrase = "fixture-only distinct passphrase 33"
const username = "fixture-registration-0123"
const password = "fixture-portal-password-0456"
const secondPassword = "fixture-portal-password-edited"
const privatePath = "/dashboard/applications"

test("account-scoped vault encrypts, unlocks, copies, relocks and deletes fictional credentials", async ({ browser, baseURL }) => {
  test.skip(!isolated, "Requires the isolated multi-user fixture.")
  test.setTimeout(180_000)
  const ownerId = process.env.SHOURYA_TEST_STUDENT!
  const adminId = process.env.SHOURYA_TEST_SECOND_ADMIN!
  async function session(id: string, local: boolean) {
    return encode({ secret: process.env.AUTH_SECRET!, salt: "authjs.session-token", token: { accountId: id, ...(local ? { accountVersion: 0 } : {}) } })
  }
  async function open(id: string, local: boolean) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] })
    const token = await session(id, local)
    await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }])
    return context.newPage()
  }
  const first = await open(ownerId, true)
  const other = await open(adminId, false)
  const posted: string[] = []
  const logged: string[] = []
  first.on("request", req => {
    if (req.method() === "POST" && new URL(req.url()).pathname === privatePath) posted.push(req.postData() ?? "")
  })
  first.on("console", message => logged.push(message.text()))
  first.on("pageerror", error => logged.push(error.message))
  const screenshot = (page: Page, name: string) => page.screenshot({
    path: "visual-review/phase-3.3/" + name + ".png", animations: "disabled", style: "nextjs-portal{display:none!important}",
  })
  const action = (page: Page, includes: string) => page.waitForRequest(req => req.method() === "POST" && (req.postData() ?? "").includes(includes))
  async function replay(request: Request, visitor: Page, useOwnScope = false) {
    const headers = await request.allHeaders()
    const forwarded = Object.fromEntries(Object.entries(headers).filter(([name]) => ["next-action", "content-type", "accept", "origin", "next-router-state-tree"].includes(name)))
    return visitor.request.post(request.url(), { headers: forwarded, data: useOwnScope ? (request.postData() ?? "").replaceAll(ownerId, adminId) : request.postDataBuffer()! })
  }
  async function create(page: Page, name: string, government = false) {
    await page.getByRole("button", { name: "New application" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByLabel("Examination name").fill(name)
    if (government) {
      await dialog.getByLabel("Category").selectOption("Government Job")
      await dialog.getByLabel("Exam status").selectOption("Not Applicable")
      await expect(dialog.getByLabel("Expected SSB month")).toHaveCount(0)
      await expect(dialog.getByText("Examination marks (optional)")).toHaveCount(0)
    } else {
      await dialog.getByLabel("Expected SSB month").fill("2099-07")
      await dialog.getByLabel("Exam status").selectOption("Completed")
      await dialog.getByText("Examination marks (optional)").click()
      await dialog.getByLabel("Total examination marks").fill("300")
      await dialog.getByLabel("Marks attempted").fill("240")
      await dialog.getByLabel("Score obtained").fill("178")
    }
    await dialog.getByRole("button", { name: "Save application" }).click()
    await expect(dialog.getByRole("button", { name: "Edit Details" })).toBeVisible()
    return dialog
  }
  try {
    await first.goto(privatePath)
    await expect(first.getByRole("link", { name: "Exam Applications" })).toBeVisible()
    await expect(first.getByText("Start your application record")).toBeVisible()
    await screenshot(first, "new-account-empty")
    const dialog = await create(first, "Fixture scored defence", false)
    for (const score of ["300", "240", "178"]) await expect(dialog.getByText(score, { exact: true })).toBeVisible()
    await expect(dialog.getByRole("textbox")).toHaveCount(0)
    await screenshot(first, "read-only-details")
    await dialog.getByRole("button", { name: "Edit Details" }).click()
    await dialog.getByLabel("Syllabus").fill("Fixture notes")
    await dialog.getByLabel("Supporting documents (Google Drive URL)").fill("https://drive.google.com/drive/folders/phase33-fictional")
    const editRequest = first.waitForRequest(req => req.method() === "POST" && (req.postData() ?? "").includes("Fixture notes"))
    await screenshot(first, "edit-details")
    await dialog.getByRole("button", { name: "Save application" }).click()
    const originalEdit = await editRequest
    await expect(dialog.getByText("Fixture notes")).toBeVisible()
    await dialog.getByRole("button", { name: "Set up vault" }).click()
    await dialog.getByLabel("Vault passphrase", { exact: true }).fill(phrase)
    await dialog.getByLabel("Confirm vault passphrase").fill(phrase)
    await dialog.getByRole("button", { name: "Create vault" }).click()
    await dialog.getByLabel("Login ID", { exact: true }).fill(username)
    await dialog.getByLabel("Login password").fill(password)
    const write = action(first, '"write"')
    await dialog.getByRole("button", { name: "Save credentials" }).click()
    const originalWrite = await write
    await expect(dialog.getByText("Credentials saved.")).toBeVisible()
    await expect(dialog.getByText(password, { exact: true })).toHaveCount(0)
    await dialog.getByRole("button", { name: "Show password" }).click()
    await expect(dialog.getByText(password, { exact: true })).toBeVisible()
    await dialog.getByRole("button", { name: "Copy password" }).click()
    expect(await first.evaluate(() => navigator.clipboard.readText())).toBe(password)
    await dialog.getByRole("button", { name: "Copy login ID" }).click()
    expect(await first.evaluate(() => navigator.clipboard.readText())).toBe(username)
    await dialog.getByRole("button", { name: "Hide password" }).click()
    await expect(dialog.getByText(password, { exact: true })).toHaveCount(0)
    await screenshot(first, "vault-unlocked-masked")
    await dialog.getByRole("button", { name: "Lock vault" }).click()
    await expect(dialog.getByText(username, { exact: true })).toHaveCount(0)
    await screenshot(first, "vault-locked")
    await dialog.getByRole("button", { name: "Unlock credentials" }).click()
    await dialog.getByLabel("Vault passphrase", { exact: true }).fill("fixture incorrect passphrase")
    await dialog.getByRole("button", { name: "Unlock vault" }).click()
    await expect(dialog.getByText(/Unlock failed/)).toBeVisible()
    await dialog.getByLabel("Vault passphrase", { exact: true }).fill(phrase)
    const read = action(first, '"read"')
    await first.clock.install()
    await dialog.getByRole("button", { name: "Unlock vault" }).click()
    const originalRead = await read
    await expect(dialog.getByText(username, { exact: true })).toBeVisible()
    await dialog.getByRole("button", { name: "Edit credentials" }).click()
    await dialog.getByLabel("Login password").fill(secondPassword)
    const editCredential = action(first, '"write"')
    await dialog.getByRole("button", { name: "Save credentials" }).click()
    const updatedWrite = await editCredential
    await expect(dialog.getByText("Credentials saved.")).toBeVisible()
    const asText = (request: Request) => request.postData() ?? ""
    expect(asText(originalWrite)).not.toBe(asText(updatedWrite))
    await dialog.getByRole("button", { name: "Show password" }).click()
    await expect(dialog.getByText(secondPassword, { exact: true })).toBeVisible()
    await first.clock.fastForward(21_000)
    await expect(dialog.getByText(secondPassword, { exact: true })).toHaveCount(0)
    await first.clock.fastForward(301_000)
    await expect(dialog.getByRole("button", { name: "Unlock credentials" })).toBeVisible()
    await expect(dialog.getByText(username, { exact: true })).toHaveCount(0)
    const csv = await first.request.get(privatePath + "/export")
    for (const secret of [username, password, phrase, secondPassword, "phase33-fictional"]) {
      expect(await csv.text()).not.toContain(secret)
      if (secret !== "phase33-fictional") expect(posted.join("\n")).not.toContain(secret)
      expect(logged.join("\n")).not.toContain(secret)
    }
    await other.clock.install()
    await other.goto(privatePath)
    await expect(other.getByText("Start your application record")).toBeVisible()
    const adminDialog = await create(other, "Fixture no written exam", true)
    await expect(adminDialog.getByText("Not Applicable")).toBeVisible()
    await adminDialog.getByRole("button", { name: "Set up vault" }).click()
    await adminDialog.getByLabel("Vault passphrase", { exact: true }).fill(phrase)
    await adminDialog.getByLabel("Confirm vault passphrase").fill(phrase)
    await adminDialog.getByRole("button", { name: "Create vault" }).click()
    await expect(adminDialog.getByLabel("Login ID", { exact: true })).toBeVisible()
    for (const request of [originalRead, originalWrite]) {
      const replayed = await replay(request, other)
      expect(await replayed.text()).toContain("Vault unavailable")
      expect(await (await replay(request, other, true)).text()).toContain("Application unavailable")
    }
    const otherEdit = await replay(originalEdit, other)
    expect(await otherEdit.text()).toContain("This application changed")
    const otherCSV = await other.request.get(privatePath + "/export?owner=" + ownerId)
    expect(await otherCSV.text()).not.toMatch(/Fixture scored defence|phase33-fictional/)
    const anonymous = await browser.newContext({ baseURL })
    expect((await anonymous.request.get("/api/private-applications")).status()).toBe(404)
    expect((await anonymous.request.get(privatePath + "/export")).status()).toBe(404)
    await anonymous.close()
    await mongoose.connect(process.env.MONGODB_URI!, { dbName: "shourya" })
    try {
      const db = mongoose.connection.db!
      const records = db.collection("private_exam_applications")
      const record = await records.findOne({ owner: ownerId, "fields.name": "Fixture scored defence" })
      expect(record?.credential).toHaveProperty("ciphertext")
      expect(record?.fields).not.toHaveProperty("credential")
      expect(JSON.stringify(record)).not.toMatch(new RegExp([username, password, secondPassword, phrase].join("|")))
      const configs = await db.collection("application_vaults").find({ owner: { $in: [ownerId, adminId] } }).toArray()
      expect(configs).toHaveLength(2)
      expect(configs[0].salt).not.toBe(configs[1].salt)
      expect(JSON.stringify(configs)).not.toContain(phrase)
      await first.setViewportSize({ width: 390, height: 844 })
      await first.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" })
      await expect(first.locator("html")).toHaveClass(/dark/)
      await screenshot(first, "mobile-details-dark")
      await dialog.getByRole("button", { name: "Archive", exact: true }).click()
      await dialog.getByRole("button", { name: "Confirm archive" }).click()
      await first.getByRole("button", { name: "Archived", exact: true }).click()
      await first.getByRole("button", { name: "Fixture scored defence", exact: true }).filter({ visible: true }).click()
      await dialog.getByRole("button", { name: "Permanently delete" }).click()
      const deleteRequest = action(first, "delete")
      await dialog.getByRole("button", { name: "Confirm permanent deletion" }).click()
      const originalDelete = await deleteRequest
      expect(await (await replay(originalDelete, other)).text()).toContain("This application changed")
      await expect.poll(() => records.countDocuments({ owner: ownerId, id: record?.id })).toBe(0)
      expect(await records.countDocuments({ owner: adminId, "fields.name": "Fixture no written exam" })).toBe(1)
    } finally {
      await mongoose.disconnect()
    }
    await other.context().addCookies([{ name: "authjs.session-token", value: await session(ownerId, true), url: baseURL! }])
    await other.clock.fastForward(31_000)
    await expect(adminDialog.getByRole("button", { name: "Lock vault" })).toHaveCount(0)
    await other.goto("/dashboard/settings")
    await other.getByRole("button", { name: "Sign out", exact: true }).click()
    await expect(other).toHaveURL(/\/login/)
    await first.context().clearCookies()
    await first.goto(privatePath)
    await expect(first).toHaveURL(/\/login/)
    await expect(first.getByText(username, { exact: true })).toHaveCount(0)
    if (process.env.SHOURYA_TEST_SERVER_LOG) {
      const log = await readFile(process.env.SHOURYA_TEST_SERVER_LOG, "utf8")
      for (const secret of [phrase, username, password, secondPassword]) expect(log).not.toContain(secret)
    }
  } finally {
    await Promise.all([first.context().close(), other.context().close()])
  }
})
