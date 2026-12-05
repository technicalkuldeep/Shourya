"use server"

import { AuthError } from "next-auth"
import { headers } from "next/headers"
import { signIn } from "@/auth"
import { requestAddress } from "@/services/auth-rate"
import { requestAdminRecovery, requestEmailChallenge, resetAdminPassword, resetPassword, verifyRegistration } from "@/services/local-auth"

export type FormState = { status: "idle" | "notice" | "error" | "verified" | "challenge"; text?: string; challenge?: string }

export async function performAuthAction(_: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(form)
  const operation = form.get("operation")
  const address = requestAddress(await headers())
  try {
    if (operation === "password" || operation === "login-code") {
      if (operation === "password") await signIn("password", { identifier: values.identifier, password: values.password, redirectTo: "/dashboard" })
      else await signIn("email-code", { challenge: values.challenge, code: values.code, redirectTo: "/dashboard" })
      return { status: "error", text: "Sign-in could not be completed." }
    }
    if (operation === "verify" || operation === "reset" || operation === "admin-reset") {
      const success = operation === "reset" ? await resetPassword(values, address)
        : operation === "admin-reset" ? await resetAdminPassword(values, address)
        : typeof values.challenge === "string" && typeof values.code === "string" && await verifyRegistration(values.challenge, values.code, address)
      if (success) return { status: "verified", text: operation === "verify" ? "Email verified. You can now sign in." : "Password updated. Sign in with your new password." }
      return { status: "error", text: operation === "reset" ? "This reset link is invalid or expired, or the passwords do not match." : "This code is invalid or expired, or the passwords do not match." }
    }
    if (operation === "admin-recovery") {
      const result = await requestAdminRecovery(values, address)
      if (result.status === "unavailable") return { status: "error", text: "Email delivery is currently unavailable." }
      if (result.status === "invalid") return { status: "error", text: "Enter a valid email address." }
      return { status: "challenge", text: "If the configured administrator account is eligible, a recovery code will arrive by email.", challenge: result.id }
    }
    if (operation === "register" || operation === "login" || operation === "forgot") {
      const result = await requestEmailChallenge(operation === "forgot" ? "reset" : operation, values, address)
      if (result.status === "unavailable") return { status: "error", text: "Email delivery is currently unavailable." }
      if (result.status === "invalid") return { status: "error", text: "Check the highlighted requirements and try again." }
      if (operation === "forgot") return { status: "notice", text: "If the account is eligible, a password reset link will arrive by email." }
      return { status: "challenge", text: "If the request is eligible, a six-digit code will arrive by email.", challenge: result.id }
    }
    return { status: "error", text: "This request could not be completed." }
  } catch (error) {
    if (error instanceof AuthError) return {
      status: "error",
      text: operation === "login-code" ? "This code is invalid or expired." : "Sign-in failed. Check your sign-in details and try again.",
    }
    // Auth.js uses the framework redirect signal after a successful sign-in.
    if (typeof error === "object" && error && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT;")) throw error
    return { status: "error", text: "This request could not be completed. Please try again." }
  }
}
