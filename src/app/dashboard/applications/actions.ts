"use server"
import { revalidatePath } from "next/cache"
import { connectDatabase } from "@/lib/database/connect"
import { PrivateApplication } from "@/models/private-application"
import { requireApplicationOwner } from "@/lib/applications/guard"
import { applicationEntry, applicationEntryPatch, applicationId, applicationInput, validApplicationMarks } from "@/lib/applications/rules"
import { groupDate } from "@/lib/preparation/rules"

export async function saveApplication(_: string, form: FormData) {
  const identity = await requireApplicationOwner()
  const key = applicationId.safeParse(form.get("id"))
  const revision = Number(form.get("revision"))
  if (!key.success || !Number.isSafeInteger(revision) || revision < 0) return "Refresh and try again."
  const filter = { owner: identity.owner, id: key.data }
  const operation = form.get("operation")
  try {
    const database = await connectDatabase()
    if (operation === "star" || operation === "unstar") {
      if (revision < 1) return "Refresh and try again."
      const result = await PrivateApplication.updateOne({ ...filter, revision }, { $set: { starred: operation === "star" }, $inc: { revision: 1 } })
      if (!result.matchedCount) return "This application changed. Refresh and try again."
    } else if (operation === "archive" || operation === "restore" || operation === "delete") {
      if (revision < 1) return "Refresh and try again."
      const condition = { ...filter, revision, archived: operation !== "archive" }
      const changed = operation === "delete"
        ? (await PrivateApplication.deleteOne(condition)).deletedCount
        : (await PrivateApplication.updateOne(condition, { $set: { archived: operation === "archive" }, $inc: { revision: 1 } })).matchedCount
      if (!changed) return "This application changed. Refresh and try again."
    } else {
      const parsed = applicationEntry.safeParse(Object.fromEntries(form))
      if (!parsed.success) return parsed.error.issues.find(issue => issue.code === "custom")?.message ?? "Check the required fields, dates, amounts and links."
      if (!revision) {
        if (!validApplicationMarks(parsed.data)) return "Marks attempted and score cannot exceed total examination marks."
        const defaults = applicationInput.parse({ name: parsed.data.name, role: parsed.data.name, category: parsed.data.category })
        const fields = { ...defaults, ...applicationEntryPatch(parsed.data), applied: parsed.data.applied || groupDate(new Date(), identity.timezone) }
        await PrivateApplication.init()
        if (!await PrivateApplication.exists(filter)) {
          const counters = database.connection.db!.collection<{ _id: string; next: number }>("application_order_counters")
          const counter = await counters.findOneAndUpdate({ _id: identity.owner }, { $inc: { next: 1 } }, { upsert: true, returnDocument: "after" })
            .catch(error => {
              if (error.code !== 11000) throw error
              return counters.findOneAndUpdate({ _id: identity.owner }, { $inc: { next: 1 } }, { returnDocument: "after" })
            })
          if (!counter) return "The application order could not be reserved. Try again."
          await PrivateApplication.updateOne(filter, { $setOnInsert: { ...filter, fields, position: counter.next, archived: false, revision: 1 } }, { upsert: true })
        }
      } else {
        const condition = { ...filter, revision }
        const record = await PrivateApplication.findOne(condition).select({ fields: 1 }).lean()
        if (!record) return "This application changed. Refresh and try again."
        if (!validApplicationMarks(parsed.data, record.fields)) return "Marks attempted and score cannot exceed total examination marks."
        const change = applicationEntryPatch(parsed.data, record.fields)
        const updates = Object.fromEntries(Object.entries(change).map(([key, value]) => ["fields." + key, value]))
        if (!(await PrivateApplication.updateOne(condition, { $set: updates, $inc: { revision: 1 } })).matchedCount) {
          return "This application changed. Refresh and try again."
        }
      }
    }
    revalidatePath("/dashboard/applications")
    return "Saved."
  } catch (error) {
    if (!revision && (error as { code?: number }).code === 11000 && await PrivateApplication.exists(filter)) return "Saved."
    return "The application could not be saved. Try again."
  }
}
