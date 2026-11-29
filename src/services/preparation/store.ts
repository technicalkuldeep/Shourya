import "server-only"
import { randomBytes } from "node:crypto"
import { connectDatabase } from "@/lib/database/connect"
import { Preparation, type PreparationRecord } from "@/models/preparation"

export const sharedOwner = "catalogue"
export const newId = () => randomBytes(12).toString("hex")
export async function preparationStore() {
  await connectDatabase()
  return Preparation
}

export async function listRecords(owner: string, filter: Partial<PreparationRecord> = {}, limit = 200, skip = 0) {
  const db = await preparationStore()
  return db.find({ ...filter, owner }).sort({ order: 1, id: 1 }).skip(skip).limit(limit).lean()
}

export async function requireReference(kind: string, id: string, owner = sharedOwner) {
  const db = await preparationStore()
  const record = await db.findOne({ owner, kind, id, archived: false }).lean()
  if (!record) throw new Error("A selected record is unavailable.")
  return record
}

export function data<T>(record: { data: Record<string, unknown> }) {
  return record.data as T
}
