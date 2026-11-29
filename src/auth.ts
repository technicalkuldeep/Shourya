import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import { env } from "@/lib/env"
import { resolveGoogleIdentity } from "@/lib/auth/identity"
import { recordLogin } from "@/services/accounts"
import { authorizePassword, authorizeOtp } from "@/services/local-auth"
import { emailConfiguration } from "@/lib/auth/email"

declare module "next-auth" {
  interface Session { accountId?: string; accountVersion?: number; googleAuthenticatedAt?: number }
  interface User { accountVersion?: number }
}

const configured = NextAuth(() => {
  const configuration = env()
  return {
    secret: configuration.AUTH_SECRET,
    providers: [
      Google({ clientId: configuration.AUTH_GOOGLE_ID, clientSecret: configuration.AUTH_GOOGLE_SECRET }),
      Credentials({ id: "password", name: "Password", authorize: authorizePassword }),
      ...(emailConfiguration() ? [Credentials({ id: "email-code", name: "Email code", authorize: authorizeOtp })] : []),
    ],
    session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
    pages: { signIn: "/login", error: "/login" },
    logger: { error: () => console.error("Shourya authentication failed") },
    callbacks: {
      async jwt({ token, account, profile, user }) {
        if (!account) return token
        if (account.type === "credentials" && user?.id && typeof user.accountVersion === "number") {
          delete token.googleAuthenticatedAt
          token.accountId = user.id
          token.accountVersion = user.accountVersion
          return token
        }
        const identity = account.provider === "google" && resolveGoogleIdentity(profile, configuration.ADMIN_EMAIL)
        if (!identity) throw new Error("Verified Google identity required")
        const existing = await recordLogin(identity)
        token.accountId = existing.id
        token.accountVersion = existing.version
        token.googleAuthenticatedAt = Date.now()
        return token
      },
      session({ session, token }) {
        if (typeof token.accountId === "string") session.accountId = token.accountId
        if (typeof token.accountVersion === "number") session.accountVersion = token.accountVersion
        if (typeof token.googleAuthenticatedAt === "number") session.googleAuthenticatedAt = token.googleAuthenticatedAt
        return session
      },
    },
  }
})

export const { auth, handlers, signIn, signOut } = configured
