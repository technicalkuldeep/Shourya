import "server-only"
import { Types } from "mongoose"
import { after } from "next/server"
import { env } from "@/lib/env"
import { connectDatabase } from "@/lib/database/connect"
import { User } from "@/models/user"
import { EmailChallenge } from "@/models/email-auth"
import { brevoDelivery, emailConfiguration, type EmailMessage } from "@/lib/auth/email"
import { authDigest, challengeId, dailyAllowance, openChallenge, otpLifetime, randomCode, resetLifetime, resetToken, type EmailPurpose } from "@/lib/auth/challenge"
import { adminResetInput, challengeIdInput, emailInput, otpInput, passwordLoginInput, registrationInput, resetInput } from "@/lib/auth/inputs"
import { hashPassword, verifyPassword } from "@/lib/auth/password"
import { requestAddress, takeCooldown, takeLimit } from "./auth-rate"

const minute = 60_000
const hour = 60 * minute
const day = 24 * hour
const verified = { authMethod: "password" as const, emailVerifiedAt: { $type: "date" as const }, role: "USER" as const }
let dummyHash: Promise<string> | undefined

function makeMessage(to: string, purpose: EmailPurpose, code: string): EmailMessage {
  const subject = { register: "Verify your Shourya email", login: "Your Shourya sign-in code", reset: "Reset your Shourya password", "admin-reset": "Your Shourya administrator recovery code" }[purpose]
  const resetUrl = new URL("/login?view=reset", env().AUTH_URL)
  if (purpose === "reset") resetUrl.hash = new URLSearchParams({ token: code }).toString()
  const instruction = purpose === "reset" ? `Open ${resetUrl.href} within 20 minutes.` : `Enter ${code} in Shourya within 5 minutes.`
  const body = purpose === "reset"
    ? `<p>Use this single-use link within 20 minutes.</p><p><a href="${resetUrl.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}" style="background:#17253b;color:white;padding:12px 18px;border-radius:8px;text-decoration:none">Reset password</a></p>`
    : `<p>Enter this code in Shourya within 5 minutes.</p><p style="font-size:30px;letter-spacing:.16em;font-weight:bold">${code}</p>`
  return { to, subject, text: `${instruction}\n\nIf you did not request this, you can ignore it.`, html: `<div style="font-family:system-ui,sans-serif;color:#17253b;max-width:480px;padding:24px"><strong>shourya.</strong><h1 style="font-size:24px">${subject}</h1>${body}<p>If you did not request this, you can ignore it.</p></div>` }
}

export async function requestEmailChallenge(purpose: EmailPurpose, values: Record<string, unknown>, address: string) {
  const config = emailConfiguration()
  if (!config) return { status: "unavailable" as const }
  const validEmail = emailInput.safeParse(values.email)
  const registration = purpose === "register" ? registrationInput.safeParse(values) : null
  if (!validEmail.success || registration?.success === false) return { status: "invalid" as const }
  const email = validEmail.data
  const id = challengeId()
  const accepted = { status: "accepted" as const, id }

  if (!await takeLimit("email-ip", address, 20, hour)) return accepted
  if (!await takeLimit("email-recipient", email, 5, hour)) return accepted
  if (!await takeCooldown(email, minute)) return accepted

  await connectDatabase()
  await Promise.all([User.init(), EmailChallenge.init()])
  const account = await User.findOne({ email }).select("authMethod role emailVerifiedAt sessionVersion").lean()
  const canRegister = registration?.success && !account && email !== env().ADMIN_EMAIL
  const canProve = !registration && account?.authMethod === "password" && account.role === "USER" && account.emailVerifiedAt && email !== env().ADMIN_EMAIL
  if (!canRegister && !canProve) return accepted
  if (!await takeLimit("email-daily", "brevo", dailyAllowance(config.EMAIL_DAILY_LIMIT, purpose), day)) return accepted

  const code = purpose === "reset" ? resetToken() : randomCode()
  const now = new Date()
  const pending = canRegister && registration.success ? {
    name: registration.data.name, username: registration.data.username,
    passwordHash: await hashPassword(registration.data.password),
  } : null
  const where = { email, purpose, issuedAt: { $lte: new Date(now.getTime() - minute) } }
  const challenge = {
    id,
    digest: purpose === "reset" ? authDigest(config.EMAIL_OTP_SECRET, purpose, code) : authDigest(config.EMAIL_OTP_SECRET, purpose, id, code),
    issuedAt: now,
    expiresAt: new Date(now.getTime() + (purpose === "reset" ? resetLifetime : otpLifetime)),
    attempts: 0,
    consumedAt: null,
    ...(pending ? { pending } : { accountId: account?._id.toString(), sessionVersion: account?.sessionVersion }),
  }
  try {
    await EmailChallenge.updateOne(where, { $set: challenge }, { upsert: true })
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return accepted
    throw error
  }
  after(async () => {
    try {
      await brevoDelivery(config).send(makeMessage(email, purpose, code))
    } catch {
      await EmailChallenge.updateOne({ id }, { $set: { expiresAt: new Date() }, $unset: { pending: 1 } }).catch(() => {
        console.error("Could not expire a failed email challenge")
      })
    }
  })
  return accepted
}

/** Admin recovery always returns the same shape, whether or not the configured account qualifies. */
export async function requestAdminRecovery(values: Record<string, unknown>, address: string) {
  const config = emailConfiguration()
  const validEmail = emailInput.safeParse(values.email)
  const id = challengeId()
  if (!config || !validEmail.success) return { status: config ? "invalid" as const : "unavailable" as const }
  const email = validEmail.data
  if (!await takeLimit("email-ip", address, 20, hour) ||
    !await takeLimit("email-recipient", email, 5, hour) ||
    !await takeCooldown(email, minute)) return { status: "accepted" as const, id }

  await connectDatabase()
  await Promise.all([User.init(), EmailChallenge.init()])
  const configuration = env()
  const account = email === configuration.ADMIN_EMAIL
    ? await User.findOne({ email: configuration.ADMIN_EMAIL, role: "ADMIN", authMethod: "google", googleId: { $not: /^local:/ }, emailVerifiedAt: { $type: "date" } }).select("sessionVersion").lean()
    : null
  if (account && await takeLimit("email-daily", "brevo", dailyAllowance(config.EMAIL_DAILY_LIMIT, "admin-reset"), day)) {
    const code = randomCode()
    const now = new Date()
    const where: { email: string; purpose: EmailPurpose; issuedAt: { $lte: Date } } = { email, purpose: "admin-reset", issuedAt: { $lte: new Date(now.getTime() - minute) } }
    try {
      await EmailChallenge.updateOne(where, { $set: {
      id,
      digest: authDigest(config.EMAIL_OTP_SECRET, "admin-reset", id, code),
      issuedAt: now,
      expiresAt: new Date(now.getTime() + otpLifetime),
      attempts: 0,
      consumedAt: null,
      accountId: account._id.toString(),
      sessionVersion: account.sessionVersion ?? 0,
      } }, { upsert: true })
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return { status: "accepted" as const, id }
      throw error
    }
    after(async () => {
      try {
        await brevoDelivery(config).send(makeMessage(email, "admin-reset", code))
      } catch {
        await EmailChallenge.updateOne({ id }, { $set: { expiresAt: new Date() } }).catch(() => {
          console.error("Could not expire a failed email challenge")
        })
      }
    })
  }
  return { status: "accepted" as const, id }
}

async function consumeCode(purpose: "register" | "login", id: string, code: string, address: string) {
  const config = emailConfiguration()
  const parsedCode = otpInput.safeParse(code)
  if (!config || !challengeIdInput.safeParse(id).success || !parsedCode.success) return null
  if (!await takeLimit("code-ip", address, 30, minute)) return null
  await connectDatabase()
  const now = new Date()
  const filter = openChallenge(id, purpose, now)
  const digest = authDigest(config.EMAIL_OTP_SECRET, purpose, id, parsedCode.data)
  const challenge = await EmailChallenge.findOneAndUpdate({ ...filter, digest }, { $set: { consumedAt: now }, $unset: { pending: 1 } }, { returnDocument: "before" }).lean()
  if (!challenge) await EmailChallenge.updateOne(filter, { $inc: { attempts: 1 } })
  return challenge
}

export async function resetAdminPassword(input: Record<string, unknown>, address: string) {
  const config = emailConfiguration()
  const parsed = adminResetInput.safeParse(input)
  if (!config || !parsed.success || !await takeLimit("reset-ip", address, 15, minute)) return false
  await connectDatabase()
  const now = new Date()
  const digest = authDigest(config.EMAIL_OTP_SECRET, "admin-reset", parsed.data.challenge, parsed.data.code)
  const filter = openChallenge(parsed.data.challenge, "admin-reset", now)
  const challenge = await EmailChallenge.findOneAndUpdate({ ...filter, digest }, { $set: { consumedAt: now } }, { returnDocument: "before" }).lean()
  if (!challenge) {
    await EmailChallenge.updateOne(filter, { $inc: { attempts: 1 } })
    return false
  }
  if (!challenge.accountId || typeof challenge.sessionVersion !== "number") return false
  const passwordHash = await hashPassword(parsed.data.password)
  const versionFilter = challenge.sessionVersion === 0
    ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] }
    : { sessionVersion: challenge.sessionVersion }
  const result = await User.updateOne({
    _id: challenge.accountId,
    email: env().ADMIN_EMAIL,
    role: "ADMIN",
    authMethod: "google",
    googleId: { $not: /^local:/ },
    emailVerifiedAt: { $type: "date" },
    ...versionFilter,
  }, { $set: { passwordHash, passwordUpdatedAt: now }, $inc: { sessionVersion: 1 } })
  return result.modifiedCount === 1
}

export async function verifyRegistration(id: string, code: string, address: string) {
  const challenge = await consumeCode("register", id, code, address)
  if (!challenge?.pending?.passwordHash || challenge.email === env().ADMIN_EMAIL) return false
  const _id = new Types.ObjectId()
  try {
    await User.init()
    await User.create({
      _id, googleId: "local:" + _id.toString(), email: challenge.email, normalizedEmail: challenge.email,
      ...challenge.pending, role: "USER", authMethod: "password", emailVerifiedAt: new Date(),
      passwordUpdatedAt: new Date(), lastLogin: new Date(), sessionVersion: 0,
    })
    return true
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false
    throw error
  }
}

export async function authorizePassword(input: Partial<Record<string, unknown>>, request: Request) {
  const result = passwordLoginInput.safeParse(input)
  if (!result.success) return null
  const { identifier, password } = result.data
  if (!await takeLimit("password-ip", requestAddress(request.headers), 30, minute)) return null
  if (!await takeLimit("password-identifier", identifier, 12, 15 * minute)) return null
  await connectDatabase()
  const field = identifier.includes("@") ? "email" : "username"
  const accounts = await User.find({ emailVerifiedAt: { $type: "date" }, passwordHash: { $type: "string" }, [field]: identifier }).select("+passwordHash").limit(2).lean()
  const account = accounts.length === 1 ? accounts[0] : undefined
  const fallbackHash = await (dummyHash ??= hashPassword("timing-only-password-for-missing-shourya-account"))
  const matches = await verifyPassword(password, account?.passwordHash ?? fallbackHash)
  if (!matches || !account?.passwordHash || (account.authMethod !== "google" && (account.role !== "USER" || account.email === env().ADMIN_EMAIL)) || typeof account.sessionVersion !== "number") return null
  return finishLogin(account._id.toString(), account.sessionVersion, account.authMethod === "google")
}

async function finishLogin(id: string, version: number, enrolledGoogle = false) {
  const account = await User.findOneAndUpdate({
    _id: id, ...(enrolledGoogle ? { authMethod: "google", emailVerifiedAt: { $type: "date" }, passwordHash: { $type: "string" } } : { ...verified, email: { $ne: env().ADMIN_EMAIL } }), sessionVersion: version,
  }, { $set: { lastLogin: new Date() } }, { returnDocument: "after" }).lean()
  return account && { id: account._id.toString(), name: account.name, email: account.email, accountVersion: version }
}

export async function authorizeOtp(input: Partial<Record<string, unknown>>, request: Request) {
  const { challenge, code } = input
  if (typeof challenge !== "string" || typeof code !== "string") return null
  const record = await consumeCode("login", challenge, code, requestAddress(request.headers))
  if (!record?.accountId || typeof record.sessionVersion !== "number") return null
  return finishLogin(record.accountId, record.sessionVersion)
}

export async function resetPassword(input: Record<string, unknown>, address: string) {
  const config = emailConfiguration()
  const parsed = resetInput.safeParse(input)
  if (!config || !parsed.success || !await takeLimit("reset-ip", address, 15, minute)) return false
  await connectDatabase()
  const digest = authDigest(config.EMAIL_OTP_SECRET, "reset", parsed.data.token)
  const pending = await EmailChallenge.findOne({ purpose: "reset", digest, consumedAt: null, expiresAt: { $gt: new Date() } }).lean()
  if (!pending?.accountId || typeof pending.sessionVersion !== "number") return false
  const passwordHash = await hashPassword(parsed.data.password)
  const now = new Date()
  const consumed = await EmailChallenge.findOneAndUpdate({ ...openChallenge(pending.id, "reset", now), digest }, { $set: { consumedAt: now } }).lean()
  if (!consumed) return false
  const result = await User.updateOne({
    _id: pending.accountId, ...verified, email: { $ne: env().ADMIN_EMAIL }, sessionVersion: pending.sessionVersion,
  }, { $set: { passwordHash, passwordUpdatedAt: now }, $inc: { sessionVersion: 1 } })
  return result.modifiedCount === 1
}
