"use server"

import { revalidatePath } from "next/cache"
import { auth, signIn, signOut } from "@/auth"
import { requireAccount } from "@/lib/auth/guards"
import { connectDatabase } from "@/lib/database/connect"
import { User } from "@/models/user"
import { accountCredentialInput } from "@/lib/auth/inputs"
import { hashPassword, verifyPassword } from "@/lib/auth/password"
import { takeLimit } from "@/services/auth-rate"

const recentWindow = 5 * 60_000

export async function verifyGoogleForCredentials() {
  const account = await requireAccount()
  if (account.authMethod === "password" || !account.googleId || account.googleId.startsWith("local:")) return
  await signIn("google", { redirectTo: "/dashboard/settings" }, { prompt: "select_account" })
}

export async function saveAccountCredentials(form: FormData) {
  const [account, session] = await Promise.all([requireAccount(), auth()])
  const parsed = accountCredentialInput.safeParse(Object.fromEntries(form))
  if (!parsed.success) return "Use a valid username and matching passwords of at least 15 characters."
  const owner = account._id.toString()
  if (!await takeLimit("credential-settings", owner, 8, 15 * 60_000)) return "Too many attempts. Try again later."
  await connectDatabase()
  await User.init()
  const stored = await User.findById(account._id).select("+passwordHash").lean()
  if (!stored?.emailVerifiedAt || session?.accountId !== owner ||
    (stored.sessionVersion ?? 0) !== (session.accountVersion ?? 0)) return "Sign in again before making changes."
  const proofAge = typeof session.googleAuthenticatedAt === "number" ? Date.now() - session.googleAuthenticatedAt : Infinity
  const freshGoogle = stored.authMethod === "google" && !stored.googleId.startsWith("local:") &&
    proofAge >= 0 && proofAge < recentWindow
  if (stored.passwordHash) {
    if (!parsed.data.currentPassword || !await verifyPassword(parsed.data.currentPassword, stored.passwordHash)) return "Enter your current account password."
  } else if (!freshGoogle) {
    return "Verify with Google before setting a username or password."
  }
  const email = stored.email.trim().toLowerCase()
  if (await User.exists({ _id: { $ne: stored._id }, $or: [{ normalizedEmail: email }, { email: new RegExp("^" + email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i") }] })) {
    return "An independent account conflicts with this email. Credential enrollment is unavailable."
  }
  const { username, password } = parsed.data
  if (username === stored.username && !password) return "Your username is already up to date."
  const hash = password ? await hashPassword(password) : null
  try {
    const result = await User.updateOne({
      _id: stored._id, sessionVersion: stored.sessionVersion ?? { $exists: false },
      passwordHash: stored.passwordHash ?? { $exists: false },
    }, {
      $set: { username, normalizedEmail: email, ...(hash ? { passwordHash: hash, passwordUpdatedAt: new Date() } : {}) },
      ...(hash ? { $inc: { sessionVersion: 1 } } : {}),
    })
    if (!result.modifiedCount) return "Your account changed. Sign in and try again."
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return "That username is unavailable or the account conflicts with another login."
    return "Your account credentials could not be saved."
  }
  if (hash) await signOut({ redirectTo: "/login" })
  revalidatePath("/dashboard/settings")
  return "Username saved."
}
