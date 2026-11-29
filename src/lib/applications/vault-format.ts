import { z } from "zod"

const base64 = /^[A-Za-z0-9+/]+={0,2}$/
export const credentialEnvelope = z.strictObject({
  version: z.literal(1),
  iv: z.string().length(16).regex(base64),
  ciphertext: z.string().min(24).max(12288).regex(base64).refine(value => value.length % 4 === 0),
})

export const vaultConfiguration = z.strictObject({
  version: z.literal(1),
  salt: z.string().length(44).regex(/^[A-Za-z0-9+/]{43}=$/),
  verifier: credentialEnvelope,
})

export type CredentialEnvelope = z.infer<typeof credentialEnvelope>
export type VaultConfiguration = z.infer<typeof vaultConfiguration>
