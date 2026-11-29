"use server"
import { revalidatePath } from "next/cache"
import { requireAccount } from "@/lib/auth/guards"
import { changeTarget } from "@/services/preparation/targets"

export async function targetAction(_: string, form: FormData) {
  const account = await requireAccount()
  try {
    await changeTarget(account._id.toString(), account.preferences.timezone, form)
    revalidatePath("/dashboard", "layout")
    return "Saved."
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return "A matching target already exists for that day."
    if (error instanceof Error && !/Mongo|Cast|Zod/.test(error.name)) return error.message
    return "Check the selected values and try again."
  }
}
