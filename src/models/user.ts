import "server-only"
import mongoose, { Schema } from "mongoose"

type Account = {
  googleId: string
  email: string
  normalizedEmail?: string
  username?: string
  passwordHash?: string
  emailVerifiedAt?: Date
  passwordUpdatedAt?: Date
  sessionVersion?: number
  preparationStartDate?: string
  authMethod?: "google" | "password"
  name: string
  image?: string
  role: "USER" | "ADMIN"
  lastLogin: Date
  createdAt: Date
  preferences: { timezone: string; theme: "system" | "light" | "dark" }
}

const schema = new Schema<Account>({
  googleId: { type: String, required: true, unique: true, immutable: true },
  email: { type: String, required: true },
  normalizedEmail: { type: String, unique: true, sparse: true },
  username: { type: String, unique: true, sparse: true },
  passwordHash: { type: String, select: false },
  emailVerifiedAt: Date,
  passwordUpdatedAt: Date,
  preparationStartDate: String,
  sessionVersion: Number,
  authMethod: { type: String, enum: ["google", "password"] },
  name: { type: String, required: true },
  image: String,
  role: { type: String, enum: ["USER", "ADMIN"], required: true },
  lastLogin: { type: Date, required: true },
  preferences: {
    timezone: { type: String, default: "Asia/Kolkata" },
    theme: { type: String, enum: ["system", "light", "dark"], default: "system" },
  },
}, { timestamps: true })

export const User = (mongoose.models.User as mongoose.Model<Account> | undefined)
  ?? mongoose.model<Account>("User", schema)
