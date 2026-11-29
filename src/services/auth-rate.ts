import "server-only"
import { isIP } from "node:net"
import { env } from "@/lib/env"
import { connectDatabase } from "@/lib/database/connect"
import { AuthCounter } from "@/models/email-auth"
import { authDigest } from "@/lib/auth/challenge"

export function requestAddress(headers: Headers) {
  // Set only behind a trusted edge that replaces incoming forwarding headers.
  const header = process.env.AUTH_CLIENT_IP_HEADER
  const address = header && headers.get(header)?.trim()
  return address && isIP(address) ? address : "unknown"
}

export async function takeLimit(scope: string, subject: string, maximum: number, windowMs: number, time = Date.now()) {
  await connectDatabase()
  const window = Math.floor(time / windowMs)
  const _id = authDigest(env().AUTH_SECRET, "rate-limit", scope, subject, String(window))
  try {
    const result = await AuthCounter.updateOne(
      { _id, count: { $lt: maximum } },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 2) * windowMs) } },
      { upsert: true, setDefaultsOnInsert: false },
    )
    return result.modifiedCount === 1 || result.upsertedCount === 1
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false
    throw error
  }
}

export async function takeCooldown(email: string, duration: number, now = new Date()) {
  await connectDatabase()
  const _id = authDigest(env().AUTH_SECRET, "email-cooldown", email)
  try {
    const result = await AuthCounter.updateOne(
      { _id, expiresAt: { $lte: now } },
      { $set: { expiresAt: new Date(now.getTime() + duration), count: 1 } },
      { upsert: true },
    )
    return result.modifiedCount === 1 || result.upsertedCount === 1
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false
    throw error
  }
}
