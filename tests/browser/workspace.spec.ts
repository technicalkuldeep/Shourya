import { expect, test } from "@playwright/test"

test("protected routes redirect unauthenticated visitors", async ({ request }) => {
  for (const path of ["/dashboard", "/dashboard/mocks", "/dashboard/settings", "/dashboard/syllabus", "/admin"]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status()).toBe(307)
    expect(response.headers().location).toBe("/login")
  }
})

test("login surfaces sanitized authentication feedback", async ({ page }) => {
  await page.goto("/login?error=AccessDenied")
  await expect(page.locator("main").getByRole("alert")).toContainText("declined")
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled()
})

test("Google provider uses the configured local callback", async ({ request, baseURL }) => {
  const response = await request.get("/api/auth/providers")
  expect(response.ok()).toBe(true)
  expect((await response.json()).google.callbackUrl).toBe(baseURL + "/api/auth/callback/google")
})

test("Google sign-in hands off to the real consent service", async ({ page, baseURL }) => {
  await page.route("https://accounts.google.com/**", route => route.abort())
  await page.goto("/login")
  const [request] = await Promise.all([
    page.waitForRequest(candidate => candidate.url().startsWith("https://accounts.google.com/")),
    page.getByRole("button", { name: "Continue with Google" }).click(),
  ])
  const destination = new URL(request.url())
  expect(destination.origin).toBe("https://accounts.google.com")
  expect(destination.searchParams.get("redirect_uri")).toBe(baseURL + "/api/auth/callback/google")
  expect(destination.searchParams.get("response_type")).toBe("code")
  expect(destination.searchParams.get("code_challenge_method")).toBe("S256")
})

test("sidebar, search and mobile navigation", async ({ page }) => {
  await page.goto("/preview")
  await expect(page.getByRole("heading", { name: "Welcome, Aspirant." })).toBeVisible()
  await page.getByRole("button", { name: "Collapse sidebar" }).click()
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible()
  await page.getByRole("button", { name: "Search workspace" }).click()
  await page.getByRole("textbox", { name: "Search pages" }).fill("revision")
  await expect(page.getByRole("dialog").getByRole("link", { name: "Revision Centre" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("button", { name: "Open navigation" }).click()
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible()
})

test("theme persists and reduced motion applies", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/login")
  await page.getByRole("button", { name: "dark theme" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator("html")).toHaveClass(/dark/)
  expect(await page.getByRole("button", { name: "Continue with Google" }).evaluate(button => getComputedStyle(button).transitionDuration)).toBe("1e-05s")
})

test("carousel expands an objective and restores focus", async ({ page }) => {
  await page.goto("/preview")
  const next = page.getByRole("button", { name: "Next objectives" })
  const track = page.locator(".objective-track")
  await expect(async () => {
    if (await track.evaluate(node => node.scrollLeft) === 0) await next.click({ timeout: 1000 })
    await expect.poll(() => track.evaluate(node => node.scrollLeft), { timeout: 1000 }).toBeGreaterThan(0)
  }).toPass({ timeout: 8000 })
  const trigger = page.getByRole("button", { name: /Profit and Loss/ })
  await trigger.click()
  await expect(page.getByRole("dialog", { name: "Profit and Loss" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test("analytics changes metrics and displays the selected reporting window", async ({ page }) => {
  await page.goto("/preview")
  await expect(page.getByRole("button", { name: "system theme" })).toHaveAttribute("aria-pressed", "true")
  await page.getByRole("combobox", { name: "Study activity date range" }).selectOption("3")
  await page.getByText("View chart data").click()
  await expect(page.locator(".chart-data dd")).toHaveCount(3)
  await page.getByRole("button", { name: "Mock scores" }).click()
  await expect(page.getByRole("button", { name: "Mock scores" })).toHaveAttribute("aria-pressed", "true")
  await expect(page.locator(".chart-data dd")).toHaveCount(4)
})

test("command search supports arrow-key focus and recovery", async ({ page }) => {
  await page.goto("/preview")
  await expect(page.getByRole("button", { name: "system theme" })).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("Control+k")
  const input = page.getByRole("textbox", { name: "Search pages" })
  await input.fill("revision")
  await input.press("ArrowDown")
  const result = page.getByRole("link", { name: "Revision Centre", exact: true }).last()
  await expect(result).toBeFocused()
  await result.press("ArrowUp")
  await expect(input).toBeFocused()
})

for (const [width, height] of [[1440, 900], [1920, 1080], [1280, 800], [768, 1024], [390, 844]]) {
  for (const theme of ["light", "dark"] as const) {
    test(`visual review ${width}x${height} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
      for (const route of ["login", "preview"]) {
        await page.goto("/" + route)
        await expect(page.locator("h1")).toBeVisible()
        for (const image of await page.locator("main img").all()) {
          await image.scrollIntoViewIfNeeded()
          await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
        }
        await page.evaluate(() => {
          document.querySelector(".objective-track")?.scrollTo({ left: 0, behavior: "instant" })
          scrollTo(0, 0)
        })
        if (route === "preview") await expect(page.locator(".recharts-surface")).toHaveCount(1)
        await page.evaluate(() => document.fonts.ready)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        const folder = `visual-review/${process.env.SHOURYA_REVIEW_FOLDER ?? "phase-1.1-after"}/${width}x${height}/${theme}`
        const style = "nextjs-portal { display: none !important; }"
        await page.screenshot({ fullPage: true, path: `${folder}/${route}.png`, style })
        if (route === "preview" && width === 1440) {
          await page.locator(".analytics-panel").screenshot({ path: `${folder}/analytics.png` })
          await page.getByRole("button", { name: /Trigonometry/ }).click()
          await page.getByRole("dialog").screenshot({ path: `${folder}/objective-detail.png` })
          await page.keyboard.press("Escape")
          await expect(page.getByRole("dialog")).toHaveCount(0)
          await page.evaluate(() => scrollTo(0, 0))
          await page.getByRole("button", { name: "Collapse sidebar" }).click()
          await page.screenshot({ path: `${folder}/sidebar-collapsed.png`, style })
        }
      }
    })
  }
}


