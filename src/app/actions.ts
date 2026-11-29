"use server"
import { AuthError } from "next-auth"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { signIn, signOut } from "@/auth"
import { requireAccount } from "@/lib/auth/guards"
import { preferencesSchema } from "@/lib/validation/preferences"
import { User } from "@/models/user"

export async function googleLogin() {
  try {
    await signIn("google", { redirectTo: "/dashboard" })
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=OAuthSignin")
    throw error
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" })
}

export async function savePreferences(_: string, form: FormData) {
  const account = await requireAccount()
  const preferences = preferencesSchema.safeParse({
    theme: form.get("theme"),
    timezone: form.get("timezone"),
  })
  if (!preferences.success) return "Choose a valid theme and timezone."
  try {
    const result = await User.updateOne({ _id: account._id }, { $set: { preferences: preferences.data } })
    if (result.matchedCount !== 1) return "Your account is unavailable. Please sign in again."
  } catch {
    return "Preferences could not be saved. Try again."
  }
  revalidatePath("/dashboard", "layout")
  return "Preferences saved."
}
