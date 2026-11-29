import "server-only"
import { cache } from "react"
import { notFound, redirect } from "next/navigation"
import { auth } from "@/auth"
import { env } from "@/lib/env"
import { findAccount } from "@/services/accounts"

export const currentAccount = cache(async () => {
  const session = await auth()
  if (!session?.accountId) return null
  const account = await findAccount(session.accountId)
  if (account?.authMethod === "password" && (!account.emailVerifiedAt || typeof session.accountVersion !== "number")) return null
  if (account && (session.accountVersion ?? 0) !== (account.sessionVersion ?? 0)) return null
  return account
})

export async function requireAccount() {
  const account = await currentAccount()
  if (!account) redirect("/login")
  return account
}

export function isAdministrator(account: { email: string; role: string; googleId?: string; authMethod?: string }) {
  return account.role === "ADMIN" && account.authMethod !== "password" && Boolean(account.googleId && !account.googleId.startsWith("local:")) && account.email === env().ADMIN_EMAIL
}

export async function requireAdministrator() {
  const account = await requireAccount()
  if (!isAdministrator(account)) notFound()
  return account
}
