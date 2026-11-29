import { applicationOwner } from "@/lib/applications/guard"
import { csvCell } from "@/lib/applications/rules"
import { privateHeaders, privateRows } from "@/lib/applications/store"

export async function GET() {
  if (!await applicationOwner()) return new Response(null, { status: 404, headers: privateHeaders })
  const { rows } = await privateRows()
  const header = ["Examination", "Role", "Category", "Applied", "Exam date", "Tentative month", "SSB month", "Status", "Fees INR", "Exam status", "Questions attempted", "Score", "Maximum score", "Marks attempted", "Result"]
  const lines = rows.map(row => [row.name, row.role, row.category, row.applied, row.examDate, row.dateMode === "Tentative month" ? row.examMonth : "", row.category === "Defence" ? row.ssbMonth : "", row.status, row.fees, row.examStatus, row.attempted, row.score, row.maxScore, row.marksAttempted ?? null, row.resultText || row.result])
  const csv = [header, ...lines].map(line => line.map(csvCell).join(",")).join("\r\n")
  return new Response(csv, { headers: { ...privateHeaders, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="exam-applications.csv"' } })
}
