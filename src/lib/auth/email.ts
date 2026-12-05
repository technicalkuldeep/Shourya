import "server-only"
import { z } from "zod"

const configuration = z.object({
  EMAIL_PROVIDER: z.literal("brevo"),
  BREVO_API_KEY: z.string().min(1),
  EMAIL_FROM: z.email(),
  EMAIL_OTP_SECRET: z.string().min(43),
  EMAIL_DAILY_LIMIT: z.coerce.number().int().min(20).max(250).default(250),
})

export function emailConfiguration() {
  const result = configuration.safeParse(process.env)
  return result.success ? result.data : null
}

export type EmailMessage = { to: string; subject: string; text: string; html: string }
export interface EmailDelivery { send(message: EmailMessage): Promise<number> }

export class EmailDeliveryError extends Error {
  constructor(readonly category: "rejected" | "network" | "timeout", readonly status?: number) {
    super("Email delivery unavailable")
    this.name = "EmailDeliveryError"
  }
}

export function brevoDelivery(config: NonNullable<ReturnType<typeof emailConfiguration>>, request = fetch): EmailDelivery {
  return {
    async send(message) {
      try {
        const response = await request("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": config.BREVO_API_KEY, "content-type": "application/json" },
          body: JSON.stringify({
            sender: { name: "Shourya", email: config.EMAIL_FROM },
            to: [{ email: message.to }],
            subject: message.subject,
            textContent: message.text,
            htmlContent: message.html,
          }),
          signal: AbortSignal.timeout(7000),
          redirect: "error",
        })
        if (!response.ok) throw new EmailDeliveryError("rejected", response.status)
        return response.status
      } catch (error) {
        if (error instanceof EmailDeliveryError) throw error
        const name = error instanceof Error ? error.name : ""
        throw new EmailDeliveryError(name === "TimeoutError" || name === "AbortError" ? "timeout" : "network")
      }
    },
  }
}
