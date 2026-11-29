"use server"

import { z } from "zod"
import { connectDatabase } from "@/lib/database/connect"
import { ApplicationVault } from "@/models/application-vault"
import { PrivateApplication } from "@/models/private-application"
import { applicationOwner, vaultEnabled } from "@/lib/applications/guard"
import { applicationId } from "@/lib/applications/rules"
import { credentialEnvelope, vaultConfiguration } from "@/lib/applications/vault-format"

const operation = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("configuration"), id: applicationId }),
  z.strictObject({ type: z.literal("initialize"), config: vaultConfiguration }),
  z.strictObject({ type: z.literal("read"), id: applicationId }),
  z.strictObject({ type: z.literal("write"), id: applicationId, envelope: credentialEnvelope }),
  z.strictObject({ type: z.literal("remove"), id: applicationId }),
])

export async function applicationVaultRequest(scope: string, input: unknown) {
  const account = await applicationOwner()
  if (!vaultEnabled() || !account || account.owner !== scope) return { error: "Vault unavailable." }
  const parsed = operation.safeParse(input)
  if (!parsed.success) return { error: "Invalid vault request." }
  const request = parsed.data
  const owner = account.owner
  try {
    await connectDatabase()
    if (request.type === "configuration") {
      const config = await ApplicationVault.findOne({ owner }).select({ _id: 0, version: 1, salt: 1, verifier: 1 }).lean()
      const record = await PrivateApplication.exists({ owner, id: request.id, credential: { $exists: true } })
      return { config: config ?? null, exists: Boolean(record) }
    }
    if (request.type === "initialize") {
      await ApplicationVault.init()
      const created = await ApplicationVault.updateOne({ owner }, { $setOnInsert: { owner, ...request.config } }, { upsert: true })
      return created.upsertedCount ? { ok: true } : { error: "A vault already exists. Unlock it to continue." }
    }
    const target = { owner, id: request.id }
    if (request.type === "read") {
      const record = await PrivateApplication.findOne(target).select({ _id: 0, credential: 1 }).lean()
      return record ? { envelope: record.credential ?? null } : { error: "Application unavailable." }
    }
    if (request.type === "write" && !await ApplicationVault.exists({ owner })) return { error: "Set up your vault first." }
    const update = request.type === "write" ? { $set: { credential: request.envelope } } : { $unset: { credential: 1 } }
    const result = await PrivateApplication.updateOne(target, update)
    return result.matchedCount ? { ok: true } : { error: "Application unavailable." }
  } catch {
    return { error: "The vault request could not be completed." }
  }
}
