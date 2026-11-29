"use server"
import { revalidatePath } from "next/cache"
import { requireAccount } from "@/lib/auth/guards"
import { saveStudent } from "@/services/preparation/student"

export async function preparationAction(_: string, form: FormData) {
  const account = await requireAccount()
  const owner = account._id.toString()
  try {
    await saveStudent(owner, account.preferences.timezone, form)
    revalidatePath("/dashboard", "layout")
    return "Saved."
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return "A matching record or active study timer already exists."
    if (error instanceof Error && error.name === "ZodError") return "Check the entered values and try again."
    if (error instanceof Error && !/Mongo|Cast/.test(error.name)) return error.message
    return "The change could not be saved."
  }
}
