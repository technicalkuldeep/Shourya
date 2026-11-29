import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
import { brevoDelivery } from "../../src/lib/auth/email"

const config = {
  EMAIL_PROVIDER: "brevo" as const, BREVO_API_KEY: "fixture-key", EMAIL_FROM: "sender@example.test",
  EMAIL_OTP_SECRET: "fixture".repeat(7), EMAIL_DAILY_LIMIT: 250,
}
const message = { to: "recipient@example.test", subject: "A transactional message", text: "Plain text", html: "<p>HTML</p>" }

it("sends transactional payloads only to the Brevo API over HTTPS", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 201 }))
  await brevoDelivery(config, request).send(message)
  const [url, init] = request.mock.calls[0]
  expect(url).toBe("https://api.brevo.com/v3/smtp/email")
  expect(init?.redirect).toBe("error")
  expect(JSON.parse(String(init?.body))).toMatchObject({ sender: { email: config.EMAIL_FROM }, to: [{ email: message.to }], textContent: message.text, htmlContent: message.html })
})

it("keeps provider responses and request errors out of public exceptions", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(new Response("private provider details", { status: 400 }))
  await expect(brevoDelivery(config, request).send(message)).rejects.toThrow(/^Email delivery unavailable$/)
  request.mockRejectedValueOnce(new Error("private timeout details"))
  await expect(brevoDelivery(config, request).send(message)).rejects.toThrow(/^Email delivery unavailable$/)
})
