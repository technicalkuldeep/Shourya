import { NextResponse } from "next/server"
import { currentAccount } from "@/lib/auth/guards"
import { listPersonalTargets, createPersonalTarget } from "@/services/personal-targets"
import { dateKey } from "@/lib/preparation/rules"

export async function GET(request: Request) {
  const account = await currentAccount()
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const day = dateKey.safeParse(new URL(request.url).searchParams.get("date"))
  if (!day.success) return NextResponse.json({ error: "A valid date is required." }, { status: 400 })
  const rows = await listPersonalTargets(account._id.toString(), day.data)
  return NextResponse.json(rows.map(row => ({ ...row, _id: String(row._id) })))
}

export async function POST(request: Request) {
  const account = await currentAccount()
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  try {
    const row = await createPersonalTarget(account._id.toString(), await request.json())
    return NextResponse.json({ ...row.toObject(), _id: String(row._id) }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && (error.name === "ZodError" || error instanceof SyntaxError)) return NextResponse.json({ error: "Check the target details." }, { status: 400 })
    return NextResponse.json({ error: "The target could not be saved." }, { status: 500 })
  }
}
