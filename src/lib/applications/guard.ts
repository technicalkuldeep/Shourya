import "server-only"
import { cache } from "react"
import { notFound } from "next/navigation"
import { currentAccount } from "@/lib/auth/guards"

export const applicationOwner = cache(async () => {
  const account = await currentAccount()
  return account ? { owner: account._id.toString(), timezone: account.preferences.timezone } : null
})

export async function requireApplicationOwner() {
  const identity = await applicationOwner()
  if (!identity) notFound()
  return identity
}

export function vaultEnabled() {
  return process.env.NODE_ENV === "development" || process.env.SHOURYA_APPLICATION_VAULT_ENABLED === "true"
}
