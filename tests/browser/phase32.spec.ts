import { expect, test } from "@playwright/test"

test("flight has a reversible camera sequence and a static reduced-motion opening", async ({ browser, baseURL }) => {
  test.setTimeout(90000)
  const context = await browser.newContext({
    baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference",
    ...(process.env.SHOURYA_RECORD_MOTION === "1" ? { recordVideo: { dir: "test-results/flight-video", size: { width: 1440, height: 900 } } } : {}),
  })
  const page = await context.newPage()
  try {
    await page.goto("/")
    const aircraft = page.locator(".flight-aircraft")
    const position = () => aircraft.evaluate(node => getComputedStyle(node).transform)
    await expect.poll(position).not.toBe("none")
    const start = await position()
    const screenshotStyle = "nextjs-portal{display:none!important}"
    await page.screenshot({ style: screenshotStyle, path: "visual-review/phase-3.2-concepts/flight-opening.png" })
    await page.mouse.move(950, 560)
    const frameProbe = page.evaluate(() => new Promise<number[]>(resolve => {
      const deltas: number[] = []
      let start = 0, previous = 0
      function sample(now: number) {
        if (!start) start = now
        if (previous) deltas.push(now - previous)
        previous = now
        if (now - start < 1600) requestAnimationFrame(sample)
        else resolve(deltas)
      }
      requestAnimationFrame(sample)
    }))
    await page.mouse.wheel(0, 480)
    await expect.poll(position).not.toBe(start)
    await page.waitForTimeout(550)
    const banking = await position()
    await page.screenshot({ style: screenshotStyle, path: "visual-review/phase-3.2-after/flight-bank.png" })
    await page.mouse.wheel(0, 580)
    await expect.poll(position).not.toBe(banking)
    await page.waitForTimeout(550)
    await page.screenshot({ style: screenshotStyle, path: "visual-review/phase-3.2-after/flight-departure.png" })
    const frames = (await frameProbe).sort((a, b) => a - b)
    const timing = { count: frames.length, medianMs: frames[Math.floor(frames.length / 2)], p95Ms: frames[Math.ceil(frames.length * .95) - 1] }
    console.info("Flight rendering sample", JSON.stringify(timing))
    await test.info().attach("flight-frame-timing", { body: JSON.stringify(timing), contentType: "application/json" })
    await page.mouse.wheel(0, -1400)
    await expect.poll(position).toBe(start)
    for (const title of ["Choose your mission.", "A plan you can see through.", "Every day counts.", "Built by discipline."]) {
      await page.getByRole("heading", { name: title, exact: true }).evaluate(node => node.scrollIntoView({ behavior: "smooth", block: "center" }))
      await page.waitForTimeout(750)
    }
    await page.getByRole("button", { name: "Mock Tests", exact: true }).click()
    await expect(page.getByRole("img", { name: /Shourya Mock Tests/ })).toBeVisible()
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(aircraft).toHaveCSS("transform", "none")
    await expect(page.locator(".flight-stage")).toHaveCSS("position", "relative")
    await expect(page.getByRole("heading", { name: /Built for the skies/ })).toBeVisible()
    await expect(page.getByRole("heading", { name: /Discipline is built daily/ })).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390)
    await page.screenshot({ style: screenshotStyle, path: "visual-review/phase-3.2-after/flight-reduced-mobile.png" })
    await page.goto("/preview/flight?concept=cut")
    await expect(page.getByRole("heading", { name: /The work before takeoff/ })).toBeVisible()
    await page.screenshot({ style: screenshotStyle, path: "visual-review/phase-3.2-concepts/editorial-cut-mobile.png" })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.screenshot({ style: screenshotStyle, path: "visual-review/phase-3.2-concepts/editorial-cut.png" })
  } finally {
    await context.close()
    if (process.env.SHOURYA_RECORD_MOTION === "1") await page.video()?.saveAs("visual-review/phase-3.2-motion/flight-walkthrough.webm")
  }
})
