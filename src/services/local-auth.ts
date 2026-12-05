import "server-only"
import { after } from "next/server"
import { Types } from "mongoose"
import { env } from "@/lib/env"
import { connectDatabase } from "@/lib/database/connect"
import { User } from "@/models/user"
import { EmailChallenge } from "@/models/email-auth"
import { brevoDelivery, emailConfiguration, EmailDeliveryError, type EmailMessage } from "@/lib/auth/email"
import { authDigest, challengeId, dailyAllowance, openChallenge, otpLifetime, randomCode, recoveryProof, type EmailPurpose } from "@/lib/auth/challenge"
import { challengeIdInput, emailInput, otpInput, passwordLoginInput, recoveryCodeInput, registrationInput, resetInput } from "@/lib/auth/inputs"
import { hashPassword, verifyPassword } from "@/lib/auth/password"
import { requestAddress, takeCooldown, takeLimit } from "./auth-rate"

const minute = 60_000
const hour = 60 * minute
const day = 24 * hour
const verified = { authMethod: "password" as const, emailVerifiedAt: { $type: "date" as const }, role: "USER" as const }
let dummyHash: Promise<string> | undefined

function makeMessage(to: string, purpose: EmailPurpose, code: string): EmailMessage {
  const subject = { register: "Verify your Shourya email", login: "Your Shourya sign-in code", reset: "Reset your Shourya password" }[purpose]
  const instruction = `Enter ${code} in Shourya within 5 minutes.`
  const body = `<p>Enter this code in Shourya within 5 minutes.</p><p style="font-size:30px;letter-spacing:.16em;font-weight:bold">${code}</p>`
  return { to, subject, text: `${instruction}\n\nIf you did not request this, you can ignore it.`, html: `<div style="font-family:system-ui,sans-serif;color:#17253b;max-width:480px;padding:24px"><strong>shourya.</strong><h1 style="font-size:24px">${subject}</h1>${body}<p>If you did not request this, you can ignore it.</p></div>` }
}

function emailMatch(email: string) {
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return { $or: [{ normalizedEmail: email }, { email: new RegExp("^" + escaped + "$", "i") }] }
}

async function deliverChallenge(config: NonNullable<ReturnType<typeof emailConfiguration>>, email: string, purpose: EmailPurpose, id: string, code: string) {
  try {
    const status = await brevoDelivery(config).send(makeMessage(email, purpose, code))
    console.info("Shourya email provider request succeeded", { purpose, status })
  } catch (error) {
    const detail = error instanceof EmailDeliveryError
      ? { category: error.category, ...(typeof error.status === "number" ? { status: error.status } : {}) }
      : { category: "unexpected" }
    console.error("Shourya email provider request failed", { purpose, ...detail })
    try {
      const expired = await EmailChallenge.updateOne({ id }, { $set: { expiresAt: new Date() }, $unset: { pending: 1 } })
      if (expired.matchedCount !== 1 && expired.modifiedCount !== 1) throw new Error("Challenge not expired")
      console.info("Shourya email challenge expired after delivery failure", { purpose })
    } catch {
      console.error("Shourya email challenge expiration failed", { purpose })
    }
  }
}

export async function requestEmailChallenge(purpose: EmailPurpose, values: Record<string, unknown>, address: string) {
  const config = emailConfiguration()
  if (!config) {
    if (purpose === "reset") console.error("Shourya email challenge creation failed", { purpose, category: "configuration" })
    return { status: "unavailable" as const }
  }
  const validEmail = emailInput.safeParse(values.email)
  const registration = purpose === "register" ? registrationInput.safeParse(values) : null
  if (!validEmail.success || registration?.success === false) return { status: "invalid" as const }
  const email = validEmail.data
  const id = challengeId()
  const accepted = { status: "accepted" as const, id }

  if (!await takeLimit("email-ip", address, 20, hour)) {
    if (purpose === "reset") console.info("Shourya email challenge was not created", { purpose, reason: "request_limit" })
    return accepted
  }
  if (!await takeLimit("email-recipient", email, 5, hour)) {
    if (purpose === "reset") console.info("Shourya email challenge was not created", { purpose, reason: "recipient_limit" })
    return accepted
  }
  if (!await takeCooldown(email, minute)) {
    if (purpose === "reset") console.info("Shourya email challenge was not created", { purpose, reason: "cooldown" })
    return accepted
  }

  await connectDatabase()
  await Promise.all([User.init(), EmailChallenge.init()])
  let account
  try {
    account = await User.findOne({ ...emailMatch(email), emailVerifiedAt: { $type: "date" } })
      .select("authMethod role emailVerifiedAt sessionVersion")
      .lean()
  } catch {
    if (purpose === "reset") console.error("Shourya email challenge creation failed", { purpose, category: "account_lookup" })
    throw new Error("Shourya account lookup unavailable")
  }
  const canRegister = registration?.success && !account && email !== env().ADMIN_EMAIL
  const canProve = purpose === "login" && !registration && account?.authMethod === "password" && account.role === "USER"
  const canRecover = purpose === "reset" && !registration && Boolean(account)
  if (!canRegister && !canProve && !canRecover) {
    if (purpose === "reset") console.info("Shourya email challenge was not created", { purpose, reason: "ineligible_account" })
    return accepted
  }
  if (!await takeLimit("email-daily", "brevo", dailyAllowance(config.EMAIL_DAILY_LIMIT, purpose), day)) {
    if (purpose === "reset") console.info("Shourya email challenge was not created", { purpose, reason: "daily_limit" })
    return accepted
  }

  const code = randomCode()
  const now = new Date()
  const pending = canRegister && registration.success ? {
    name: registration.data.name, username: registration.data.username,
    passwordHash: await hashPassword(registration.data.password),
  } : null
  const where = { email, purpose, issuedAt: { $lte: new Date(now.getTime() - minute) } }
  const challenge = {
    id,
    digest: authDigest(config.EMAIL_OTP_SECRET, purpose, id, code),
    issuedAt: now,
    expiresAt: new Date(now.getTime() + otpLifetime),
    attempts: 0,
    consumedAt: null,
    ...(pending ? { pending } : { accountId: account?._id.toString(), sessionVersion: account?.sessionVersion ?? 0 }),
  }
  try {
    const persisted = await EmailChallenge.updateOne(where, {
      $set: challenge,
      $unset: { verifiedAt: 1, verificationDigest: 1, completedAt: 1 },
    }, { upsert: true })
    if (persisted.matchedCount !== 1 && persisted.modifiedCount !== 1 && persisted.upsertedCount !== 1) throw new Error("Challenge not persisted")
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      console.info("Shourya email challenge was not created", { purpose, reason: "cooldown" })
      return accepted
    }
    console.error("Shourya email challenge creation failed", { purpose, category: "database" })
    throw error
  }
  console.info("Shourya email challenge created", { purpose })
  // Next.js after() is backed by the platform's post-response lifecycle on Vercel.
  // Keep the request path independent of Brevo latency while retaining the
  // already-persisted challenge for the deferred delivery callback.
  after(async () => deliverChallenge(config, email, purpose, id, code))
  return accepted
}

async function consumeCode(purpose: EmailPurpose, id: string, code: string, address: string) {
  const config = emailConfiguration()
  const parsedCode = otpInput.safeParse(code)
  if (!config || !challengeIdInput.safeParse(id).success || !parsedCode.success) return null
  if (!await takeLimit("code-ip", address, 30, minute)) return null
  await connectDatabase()
  const now = new Date()
  const filter = openChallenge(id, purpose, now)
  const digest = authDigest(config.EMAIL_OTP_SECRET, purpose, id, parsedCode.data)
  const challenge = await EmailChallenge.findOneAndUpdate({ ...filter, digest }, { $set: { consumedAt: now }, $unset: { pending: 1 } }, { returnDocument: "before" }).lean()
  if (!challenge) {
    await EmailChallenge.updateOne(filter, { $inc: { attempts: 1 } })
    if (purpose === "reset") {
      const prior = await EmailChallenge.findOne({ id, purpose }).select("expiresAt attempts consumedAt").lean()
      const reason = !prior ? "missing_or_expired" : prior.expiresAt <= now ? "expired" : prior.attempts >= 5 ? "attempt_limit" : prior.consumedAt ? "already_used" : "invalid_code"
      console.info("Shourya password recovery verification failed", { purpose, reason })
    }
  }
  return challenge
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

export async function verifyPasswordRecoveryCode(input: Record<string, unknown>, address: string) {
  const parsed = recoveryCodeInput.safeParse(input)
  if (!parsed.success) return null
  const challenge = await consumeCode("reset", parsed.data.challenge, parsed.data.code, address)
  if (!challenge?.accountId || typeof challenge.sessionVersion !== "number") return null
  const config = emailConfiguration()
  if (!config) return null
  const proof = recoveryProof()
  const now = new Date()
  const result = await EmailChallenge.updateOne({
    id: challenge.id,
    purpose: "reset",
    accountId: challenge.accountId,
    consumedAt: { $type: "date" },
    verifiedAt: null,
    expiresAt: { $gt: now },
  }, { $set: { verifiedAt: now, verificationDigest: authDigest(config.EMAIL_OTP_SECRET, "reset-proof", challenge.id, proof) } })
  if (result.modifiedCount !== 1) return null
  console.info("Shourya password recovery code verified", { purpose: "reset" })
  return proof
}

export async function resetPassword(input: Record<string, unknown>, address: string) {
  const config = emailConfiguration()
  const parsed = resetInput.safeParse(input)
  if (!config || !parsed.success || !await takeLimit("reset-ip", address, 15, minute)) return false
  await connectDatabase()
  const now = new Date()
  const digest = authDigest(config.EMAIL_OTP_SECRET, "reset-proof", parsed.data.challenge, parsed.data.proof)
  const challenge = await EmailChallenge.findOneAndUpdate({
    id: parsed.data.challenge,
    purpose: "reset",
    verificationDigest: digest,
    verifiedAt: { $type: "date" },
    consumedAt: { $type: "date" },
    completedAt: null,
    expiresAt: { $gt: now },
  }, { $set: { completedAt: now } }, { returnDocument: "before" }).lean()
  if (!challenge?.accountId || typeof challenge.sessionVersion !== "number") {
    console.info("Shourya password recovery completion failed", { purpose: "reset", reason: "invalid_or_expired_proof" })
    return false
  }
  const passwordHash = await hashPassword(parsed.data.password)
  const versionFilter = challenge.sessionVersion === 0
    ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] }
    : { sessionVersion: challenge.sessionVersion }
  const result = await User.updateOne({
    _id: challenge.accountId,
    $and: [emailMatch(challenge.email), versionFilter],
    emailVerifiedAt: { $type: "date" },
  }, { $set: { passwordHash, passwordUpdatedAt: now }, $inc: { sessionVersion: 1 } })
  if (result.modifiedCount === 1) {
    console.info("Shourya password recovery completed", { purpose: "reset", outcome: "success" })
    return true
  }
  console.info("Shourya password recovery completed", { purpose: "reset", outcome: "account_changed" })
  return false
}
