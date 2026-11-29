import "server-only"
import mongoose, { Schema } from "mongoose"
import type { VaultConfiguration } from "@/lib/applications/vault-format"

type ApplicationVault = VaultConfiguration & { owner: string }
const schema = new Schema<ApplicationVault>({
  owner: { type: String, required: true, immutable: true, unique: true },
  version: { type: Number, required: true },
  salt: { type: String, required: true },
  verifier: { type: Schema.Types.Mixed, required: true },
}, { timestamps: true, versionKey: false, collection: "application_vaults" })

export const ApplicationVault = (mongoose.models.ApplicationVault as mongoose.Model<ApplicationVault> | undefined)
  ?? mongoose.model<ApplicationVault>("ApplicationVault", schema)
