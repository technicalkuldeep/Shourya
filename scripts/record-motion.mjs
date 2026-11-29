import { mkdir } from "node:fs/promises"
import { chromium } from "playwright"
import sharp from "sharp"

const output = "visual-review/motion-review"
const base = process.env.SHOURYA_TEST_URL ?? "http://localhost:3000"
const width = 720
const height = 450
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: "msedge" })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: "dark", reducedMotion: "no-preference" })
  await page.goto(base + "/preview")
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" })
  await page.locator(".objective-tile img").first().evaluate(image => image.decode())
  await page.getByRole("button", { name: "system theme", pressed: true }).waitFor()

  const frames = []
  await page.screencast.start({ size: { width, height }, onFrame: frame => frames.push(frame) })
  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
  await page.getByRole("button", { name: /Trigonometry/ }).click()
  await wait(650)
  await page.keyboard.press("Escape")
  await wait(350)
  await page.getByRole("button", { name: "Collapse sidebar" }).click()
  await wait(360)
  await page.getByRole("button", { name: "Search workspace" }).click()
  await page.getByRole("textbox", { name: "Search pages" }).fill("revision")
  await wait(550)
  await page.screencast.stop()
  if (frames.length < 5) throw new Error("Insufficient browser motion frames recorded")

  const pixels = await Promise.all(frames.map(frame => sharp(frame.data)
    .resize(width, height, { fit: "fill" }).removeAlpha().raw().toBuffer()))
  const delay = frames.map((frame, index) => index + 1 < frames.length
    ? Math.min(850, Math.max(20, Math.round((frames[index + 1].timestamp - frame.timestamp))))
    : 650)
  await sharp(Buffer.concat(pixels), {
    raw: { width, height: height * frames.length, pageHeight: height, channels: 3 },
  }).gif({ delay, loop: 0, effort: 3 }).toFile(output + "/workspace-interactions.gif")
  console.log(frames.length + " browser frames recorded")
} finally {
  await browser.close()
}
