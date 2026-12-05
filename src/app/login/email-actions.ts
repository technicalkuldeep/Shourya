"use server"

import { AuthError } from "next-auth"
import { headers } from "next/headers"
import { signIn } from "@/auth"
import { requestAddress } from "@/services/auth-rate"
import { requestEmailChallenge, resetPassword, verifyPasswordRecoveryCode, verifyRegistration } from "@/services/local-auth"

export type FormState = { status: "idle" | "notice" | "error" | "verified" | "challenge" | "code-verified"; text?: string; challenge?: string; proof?: string }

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
    if (operation === "recovery-code") {
      const proof = await verifyPasswordRecoveryCode(values, address)
      return proof
        ? { status: "code-verified", text: "Code verified. Choose a new password.", challenge: String(values.challenge), proof }
        : { status: "error", text: "This code is invalid or expired. Request a new code to try again." }
    }
    if (operation === "verify" || operation === "reset") {
      const success = operation === "reset"
        ? await resetPassword(values, address)
        : typeof values.challenge === "string" && typeof values.code === "string" && await verifyRegistration(values.challenge, values.code, address)
      if (success) return { status: "verified", text: operation === "verify" ? "Email verified. You can now sign in." : "Password updated. Sign in with your new password." }
      if (operation === "reset") return { status: "error", text: "This recovery could not be completed. Request a new code and try again.", challenge: String(values.challenge ?? ""), proof: String(values.proof ?? "") }
      return { status: "error", text: "This code is invalid or expired. Request a new code to try again." }
    }
    if (operation === "register" || operation === "login" || operation === "forgot") {
      const result = await requestEmailChallenge(operation === "forgot" ? "reset" : operation, values, address)
      if (result.status === "unavailable") return { status: "error", text: "Email delivery is currently unavailable." }
      if (result.status === "invalid") return { status: "error", text: "Check the highlighted requirements and try again." }
      if (operation === "forgot") return { status: "challenge", text: "If the account is eligible, a password recovery code will arrive by email.", challenge: result.id }
      return { status: "challenge", text: "If the request is eligible, a six-digit code will arrive by email.", challenge: result.id }
    }
    return { status: "error", text: "This request could not be completed." }
  } catch (error) {
    if (operation === "forgot" || operation === "recovery-code" || operation === "reset") {
      console.error("Shourya password recovery action failed", { stage: operation, category: "server" })
    }
    if (error instanceof AuthError) return {
      status: "error",
      text: operation === "login-code" ? "This code is invalid or expired." : "Sign-in failed. Check your sign-in details and try again.",
    }
    // Auth.js uses the framework redirect signal after a successful sign-in.
    if (typeof error === "object" && error && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT;")) throw error
    return { status: "error", text: "This request could not be completed. Please try again." }
  }
}
