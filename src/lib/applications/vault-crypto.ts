import type { CredentialEnvelope, VaultConfiguration } from "./vault-format"

export const vaultIdleMs = 5 * 60 * 1000
export const revealMs = 20 * 1000
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const verifierText = "Shourya application vault v1"

type Context = ["vault" | "credential", string, string]
export type CredentialValue = { login: string; password: string }
const encode = (buffer: Uint8Array<ArrayBuffer>) => btoa(String.fromCharCode(...buffer))
const decode = (value: string) => Uint8Array.from(atob(value), char => char.charCodeAt(0))

async function derive(passphrase: string, salt: string) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"])
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: decode(salt), iterations: 600_000 },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])
}

const parameters = (iv: Uint8Array<ArrayBuffer>, context: Context) => ({
  name: "AES-GCM", iv, additionalData: encoder.encode(JSON.stringify(["shourya", 1, ...context])), tagLength: 128,
})

async function seal(key: CryptoKey, context: Context, value: string): Promise<CredentialEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = await crypto.subtle.encrypt(parameters(iv, context), key, encoder.encode(value))
  return { version: 1, iv: encode(iv), ciphertext: encode(new Uint8Array(bytes)) }
}

async function open(key: CryptoKey, context: Context, envelope: CredentialEnvelope) {
  if (envelope.version !== 1) throw new Error("Unsupported vault format")
  const bytes = await crypto.subtle.decrypt(parameters(decode(envelope.iv), context), key, decode(envelope.ciphertext))
  return decoder.decode(bytes)
}

export async function createVault(passphrase: string, owner: string) {
  const salt = encode(crypto.getRandomValues(new Uint8Array(32)))
  const key = await derive(passphrase, salt)
  const verifier = await seal(key, ["vault", owner, ""], verifierText)
  return { key, config: { version: 1, salt, verifier } satisfies VaultConfiguration }
}

export async function unlockVault(passphrase: string, owner: string, config: VaultConfiguration) {
  const key = await derive(passphrase, config.salt)
  if (await open(key, ["vault", owner, ""], config.verifier) !== verifierText) throw new Error("Invalid vault")
  return key
}

export const encryptCredential = (key: CryptoKey, owner: string, id: string, value: CredentialValue) =>
  seal(key, ["credential", owner, id], JSON.stringify(value))

export async function decryptCredential(key: CryptoKey, owner: string, id: string, envelope: CredentialEnvelope): Promise<CredentialValue> {
  const value = JSON.parse(await open(key, ["credential", owner, id], envelope))
  if (typeof value?.login !== "string" || typeof value?.password !== "string") throw new Error("Invalid credential")
  return { login: value.login, password: value.password }
}
