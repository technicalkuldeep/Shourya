import "server-only"
import { unstable_noStore as noStore } from "next/cache"
import { connectDatabase } from "@/lib/database/connect"
import { PrivateApplication } from "@/models/private-application"
import { requireApplicationOwner } from "./guard"
import { groupDate } from "@/lib/preparation/rules"
import type { ApplicationRow } from "./rules"

export const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" }

export async function privateRows() {
  noStore()
  const identity = await requireApplicationOwner()
  await connectDatabase()
  const fields = ["name", "role", "category", "eligibility", "eligibilityUrl", "syllabus", "syllabusUrl",
    "dateMode", "examDate", "examMonth", "ssbMonth", "status", "applied", "portal", "fees", "examStatus",
    "attempted", "actualDate", "attemptNotes", "score", "maxScore", "marksAttempted", "result", "resultText",
    "outcomeNotes", "documents", "remarks"]
  const projection = Object.fromEntries(fields.map(field => ["fields." + field, 1]))
  const documents = await PrivateApplication.find({ owner: identity.owner }).select({ _id: 0, id: 1, ...projection, archived: 1, revision: 1, starred: 1 }).sort({ position: 1, createdAt: 1, id: 1 }).limit(5000).lean()
  const rows: ApplicationRow[] = documents.map(row => ({ ...row.fields, id: row.id, archived: row.archived, starred: Boolean(row.starred), revision: row.revision }))
  return { rows, scope: identity.owner, today: groupDate(new Date(), identity.timezone) }
}
