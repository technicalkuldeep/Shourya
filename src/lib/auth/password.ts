import { hash, verify, type Options } from "@node-rs/argon2"

// The binding declares its algorithm constants as an ambient enum.
const options: Options = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 }
export const hashPassword = (password: string) => hash(password, options)

export async function verifyPassword(password: string, encoded: string) {
  try {
    return await verify(encoded, password)
  } catch {
    return false
  }
}
