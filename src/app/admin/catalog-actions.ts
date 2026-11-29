"use server"
import { importCatalogChapters, isCatalogKind, saveCatalogRecord } from "@/services/preparation/catalogue"

export async function catalogAction(_: string, form: FormData) {
  const kind = String(form.get("kind"))
  try {
    if (kind === "import") return await importCatalogChapters(form)
    if (!isCatalogKind(kind)) return "Unknown catalogue section."
    await saveCatalogRecord(kind, form)
    return "Saved."
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_")) throw error
    if ((error as { code?: number }).code === 11000) return "A record with this name or mapping already exists."
    if (error instanceof Error && error.name === "ZodError") return "Check the entered values and try again."
    if (error instanceof Error && !/Mongo|Cast/.test(error.name)) return error.message
    return "The change could not be saved."
  }
}
