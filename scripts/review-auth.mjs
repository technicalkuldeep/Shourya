import { mkdir } from "node:fs/promises"
import { chromium } from "playwright"
import sharp from "sharp"

const base = process.env.SHOURYA_TEST_URL ?? "http://localhost:3000"
const destination = process.argv[2] ?? "phase-1.2-after"
const style = "nextjs-portal{display:none!important}"
const browser = await chromium.launch({ channel: "msedge" })
const routes = [
  ["login", "/login"], ["register", "/login?view=register"], ["otp", "/login?view=verify"],
  ["email-code", "/login?view=email"], ["forgot", "/login?view=forgot"], ["reset", "/login?view=reset"],
  ["dashboard", "/preview"],
]

try {
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]]) {
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme, reducedMotion: "reduce" })
      for (const [label, path] of routes) {
        await page.goto(base + path)
        await page.locator("h1").waitFor()
        await page.evaluate(() => document.fonts.ready)
        for (const image of await page.locator("main img").all()) {
          await image.scrollIntoViewIfNeeded()
          await image.evaluate(node => node.decode())
        }
        await page.evaluate(() => {
          document.querySelector(".objective-track")?.scrollTo({ left: 0, behavior: "instant" })
          window.scrollTo(0, 0)
        })
        if (label === "dashboard") await page.locator(".recharts-surface").waitFor()
        const folder = `visual-review/${destination}/${width}x${height}/${colorScheme}`
        await page.screenshot({ path: `${folder}/${label}.png`, fullPage: true, style })
        if (label === "dashboard" && width === 1440) {
          for (const [index, exam] of ["afcat", "cds"].entries()) {
            await page.locator(".exam-card").nth(index).screenshot({ path: `${folder}/${exam}.png` })
          }
        }
      }
      await page.close()
    }
  }

  if (destination === "phase-1.2-after") {
    const output = "visual-review/phase-1.2-motion"
    await mkdir(output, { recursive: true })
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: "dark", reducedMotion: "no-preference" })
    await page.goto(base + "/login")
    await page.addStyleTag({ content: style })
    await page.getByRole("button", { name: "system theme", pressed: true }).waitFor()
    const frames = []
    const width = 720
    const height = 450
    await page.screencast.start({ size: { width, height }, onFrame: frame => frames.push(frame) })
    const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
    await page.getByRole("link", { name: "Create an account" }).click()
    await page.getByRole("heading", { name: "Create your account" }).waitFor()
    await wait(320)
    await page.getByLabel("Password", { exact: true }).fill("a sample passphrase for review")
    await page.getByRole("button", { name: "Show password", exact: true }).click()
    await wait(450)
    await page.getByRole("link", { name: "Back to sign in" }).click()
    await wait(550)
    await page.screencast.stop()
    const buffers = await Promise.all(frames.map(frame => sharp(frame.data).resize(width, height, { fit: "fill" }).removeAlpha().raw().toBuffer()))
    if (buffers.length < 5) throw new Error("Too few motion frames")
    const delay = frames.map((frame, index) => index + 1 < frames.length ? Math.min(700, Math.max(20, Math.round(frames[index + 1].timestamp - frame.timestamp))) : 550)
    await sharp(Buffer.concat(buffers), { raw: { width, height: height * frames.length, pageHeight: height, channels: 3 } })
      .gif({ delay, loop: 0, effort: 3 }).toFile(output + "/auth-transitions.gif")
    console.log(frames.length + " source motion frames")
  }
} finally {
  await browser.close()
}
