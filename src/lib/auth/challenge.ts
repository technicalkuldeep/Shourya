import { createHmac, randomBytes, randomInt, randomUUID } from "node:crypto"

export type EmailPurpose = "register" | "login" | "reset" | "admin-reset"
export const otpLifetime = 5 * 60_000
export const resetLifetime = 20 * 60_000
export const randomCode = () => String(randomInt(1_000_000)).padStart(6, "0")
export const challengeId = randomUUID
export const resetToken = () => randomBytes(32).toString("hex")

export function authDigest(secret: string, ...parts: string[]) {
  return createHmac("sha256", secret).update(JSON.stringify(parts)).digest("hex")
}

export function openChallenge(id: string, purpose: EmailPurpose, now: Date) {
  return { id, purpose, expiresAt: { $gt: now }, consumedAt: null, attempts: { $lt: 5 } }
}

export function dailyAllowance(total: number, purpose: EmailPurpose) {
  return purpose === "login" ? total - Math.ceil(total / 5) : total
}
