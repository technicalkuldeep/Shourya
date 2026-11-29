import "server-only"
import mongoose, { Schema } from "mongoose"
import type { ApplicationFields } from "@/lib/applications/rules"

import type { CredentialEnvelope } from "@/lib/applications/vault-format"

export type ApplicationRecord = { owner: string; id: string; fields: ApplicationFields; archived: boolean; revision: number; position?: number; starred?: boolean; createdAt?: Date; credential?: CredentialEnvelope }
const schema = new Schema<ApplicationRecord>({
  owner: { type: String, required: true, immutable: true },
  id: { type: String, required: true, immutable: true },
  fields: { type: Schema.Types.Mixed, required: true },
  position: Number,
  starred: { type: Boolean, default: false },
  credential: { type: Schema.Types.Mixed },
  archived: { type: Boolean, default: false },
  revision: { type: Number, default: 1 },
}, { timestamps: true, versionKey: false, collection: "private_exam_applications" })
schema.index({ owner: 1, position: 1, createdAt: 1, id: 1 })
schema.index({ owner: 1, id: 1 }, { unique: true })
schema.index({ owner: 1, archived: 1, "fields.applied": -1 })

export const PrivateApplication = (mongoose.models.PrivateApplication as mongoose.Model<ApplicationRecord> | undefined)
  ?? mongoose.model<ApplicationRecord>("PrivateApplication", schema)
