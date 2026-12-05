import "server-only"
import mongoose, { Schema, type Model } from "mongoose"
import type { EmailPurpose } from "@/lib/auth/challenge"

type Challenge = {
  id: string
  email: string
  purpose: EmailPurpose
  digest: string
  expiresAt: Date
  issuedAt: Date
  consumedAt: Date | null
  verifiedAt?: Date | null
  verificationDigest?: string
  completedAt?: Date | null
  attempts: number
  accountId?: string
  sessionVersion?: number
  pending?: { name: string; username: string; passwordHash: string }
}

const challenges = new Schema<Challenge>({
  id: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  purpose: { type: String, required: true },
  digest: { type: String, required: true },
  issuedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  consumedAt: { type: Date, default: null },
  verifiedAt: { type: Date, default: null },
  verificationDigest: String,
  completedAt: { type: Date, default: null },
  attempts: { type: Number, default: 0 },
  accountId: String,
  sessionVersion: Number,
  pending: { name: String, username: String, passwordHash: String },
})
challenges.index({ email: 1, purpose: 1 }, { unique: true })
challenges.index({ purpose: 1, digest: 1 })
export const EmailChallenge = mongoose.models.EmailChallenge as Model<Challenge> | undefined
  ?? mongoose.model<Challenge>("EmailChallenge", challenges)

type Counter = { _id: string; count: number; expiresAt: Date }
const counters = new Schema<Counter>({
  _id: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
})
export const AuthCounter = mongoose.models.AuthCounter as Model<Counter> | undefined
  ?? mongoose.model<Counter>("AuthCounter", counters)
