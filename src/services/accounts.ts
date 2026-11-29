import "server-only"
import { connectDatabase } from "@/lib/database/connect"
import { User } from "@/models/user"
import type { resolveGoogleIdentity } from "@/lib/auth/identity"

export async function recordLogin(identity: NonNullable<ReturnType<typeof resolveGoogleIdentity>>) {
  await connectDatabase()
  await User.init()
  const filter = { googleId: identity.googleId }
  const { googleId, ...profile } = identity
  if (await User.exists({ email: profile.email, googleId: { $ne: googleId } })) {
    throw new Error("Account sign-in conflict")
  }
  const now = new Date()
  const update = {
    $set: { ...profile, normalizedEmail: profile.email, authMethod: "google" as const, emailVerifiedAt: now, lastLogin: now },
    $setOnInsert: { googleId },
  }
  try {
    const account = await User.findOneAndUpdate(filter, update, { upsert: true, returnDocument: "after" })
    return { id: account.id as string, version: account.sessionVersion ?? 0 }
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error
    const account = await User.findOneAndUpdate(filter, { $set: update.$set }, { returnDocument: "after" })
    if (!account) throw new Error("Account sign-in conflict")
    return { id: account.id as string, version: account.sessionVersion ?? 0 }
  }
}

export async function findAccount(id: string) {
  await connectDatabase()
  return User.findById(id).lean()
}
