"use server"
import { revalidatePath } from "next/cache"
import { performanceWorkspace } from "@/services/preparation/performance"
import { id } from "@/lib/preparation/rules"
import { mockResult } from "@/lib/preparation/performance"

export async function saveMock(_: string, form: FormData) {
  const ws = await performanceWorkspace()
  const key = id.safeParse(form.get("id"))
  if (!key.success) return "Invalid test identifier."
  const filter = { owner: ws.owner, kind: "mock", id: key.data }
  const revision = Number(form.get("revision"))
  if (!Number.isSafeInteger(revision) || revision < 0) return "Invalid test revision."
  try {
    if (form.get("operation") === "delete") {
      const updated = await ws.db.updateOne({ ...filter, archived: false, revision }, { $set: { archived: true }, $inc: { revision: 1 } })
      if (!updated.matchedCount) return "This test changed. Refresh and try again."
    } else {
      const input = Object.fromEntries(form)
      const breakdown = [...form].flatMap(([name, value]) => {
        if (!name.startsWith("obtained-")) return []
        const ref = name.slice("obtained-".length)
        const maximum = form.get("maximum-" + ref)
        if (value === "" && !maximum) return []
        return [{ ref, obtained: value === "" ? NaN : value, maximum }]
      })
      const parsed = mockResult.safeParse({ ...input, chapters: [...new Set(form.getAll("chapter"))], breakdown })
      if (!parsed.success) return parsed.error.issues.find(issue => issue.code === "custom")?.message ?? "Check the required fields, score and optional results."
      const data = parsed.data
      const current = revision ? await ws.db.findOne({ ...filter, archived: false, revision }).lean() : null
      if (revision && !current) return "This test changed. Refresh and try again."
      const option = ws.options.find(row => row.exam === data.exam && row.variant === data.variant)
      const subject = option?.subjects.find(row => row.id === data.subject)
      const retained = current && current.data.type === data.type && current.data.exam === data.exam && current.data.variant === data.variant &&
        current.data.subject === data.subject && (current.data.chapters as string[]).length === data.chapters.length &&
        data.chapters.every(value => (current.data.chapters as string[]).includes(value))
      if (!retained && (!option || (data.type !== "Full-length" && !subject) ||
        (data.type === "Chapter" && (!data.chapters.length || data.chapters.some(value => !subject?.chapters.some(chapter => chapter.id === value)))))) return "Choose an applicable examination, subject and chapter."
      const breakdownRefs = new Set(data.type === "Full-length" ? option?.subjects.map(item => item.id) ?? [] : data.type === "Chapter" ? data.chapters : [])
      const previousRefs = new Set(retained ? (current?.data.breakdown as { ref: string }[] | undefined)?.map(item => item.ref) : [])
      if (data.breakdown && new Set(data.breakdown.map(item => item.ref)).size !== data.breakdown.length) return "Enter one score per subject or chapter."
      if (data.breakdown?.some(item => !breakdownRefs.has(item.ref) && !previousRefs.has(item.ref))) return "Breakdown scores must belong to the selected test."
      if (data.type !== "Chapter") data.chapters = []
      if (data.type === "Full-length") data.subject = ""
      const fields = { name: data.title, day: data.day, data: Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) }
      if (current) {
        if (!(await ws.db.updateOne({ ...filter, revision, archived: false }, { $set: fields, $inc: { revision: 1 } })).matchedCount) return "This test changed. Refresh and try again."
      } else {
        await ws.db.init()
        await ws.db.updateOne(filter, { $setOnInsert: { ...fields, scope: "", key: key.data } }, { upsert: true })
      }
    }
    revalidatePath("/dashboard", "layout")
    return "Saved."
  } catch (error) {
    if ((error as { code?: number }).code === 11000 && await ws.db.exists(filter)) return "Saved."
    return "The test could not be saved. Try again."
  }
}




