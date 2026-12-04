import "server-only"
import mongoose, { Schema, type Model } from "mongoose"

export type PersonalTargetRecord = {
  userId: string; title: string; description: string; targetDate: string; completed: boolean;
  completedAt: Date | null; createdAt: Date; updatedAt: Date;
}

const schema = new Schema<PersonalTargetRecord>({
  userId: { type: String, required: true, immutable: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, default: "", maxlength: 2000 },
  targetDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
}, { collection: "personal_targets", timestamps: true, versionKey: false })
schema.index({ userId: 1, targetDate: 1 })

export const PersonalTarget = (mongoose.models.PersonalTarget as Model<PersonalTargetRecord> | undefined)
  ?? mongoose.model<PersonalTargetRecord>("PersonalTarget", schema)
