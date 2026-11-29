import "server-only"
import mongoose, { Schema, type Model } from "mongoose"

export type PreparationRecord = {
  id: string; kind: string; owner: string; scope: string; key: string; name: string;
  parent: string; chapter: string; day: string; order: number; archived: boolean;
  slot?: string; data: Record<string, unknown>; revision: number; createdAt: Date; updatedAt: Date;
}

const schema = new Schema<PreparationRecord>({
  id: { type: String, required: true, unique: true, immutable: true },
  kind: { type: String, required: true, immutable: true },
  owner: { type: String, required: true, immutable: true },
  scope: { type: String, default: "" },
  key: { type: String, required: true },
  name: { type: String, required: true },
  parent: { type: String, default: "" },
  chapter: { type: String, default: "" },
  day: { type: String, default: "" },
  order: { type: Number, default: 0 },
  archived: { type: Boolean, default: false },
  slot: String,
  data: { type: Schema.Types.Mixed, default: {} },
  revision: { type: Number, default: 1 },
}, { timestamps: true, versionKey: false, id: false })
schema.index({ owner: 1, kind: 1, scope: 1, key: 1 }, { unique: true })
schema.index({ owner: 1, slot: 1 }, { unique: true, partialFilterExpression: { slot: { $type: "string" } } })
schema.index({ owner: 1, kind: 1, archived: 1, order: 1, id: 1 })
schema.index({ owner: 1, kind: 1, chapter: 1, day: 1 })
schema.index({ owner: 1, kind: 1, archived: 1, day: 1 })

export const Preparation = (mongoose.models.Preparation as Model<PreparationRecord> | undefined)
  ?? mongoose.model<PreparationRecord>("Preparation", schema)
