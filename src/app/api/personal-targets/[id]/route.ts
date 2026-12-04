import { NextResponse } from "next/server"
import { currentAccount } from "@/lib/auth/guards"
import { deletePersonalTarget, setPersonalTargetCompletion, updatePersonalTarget } from "@/services/personal-targets"
import { z } from "zod"

const idSchema = z.string().regex(/^[a-f\d]{24}$/i)
async function identity(context: { params: Promise<{ id: string }> }) {
  const account = await currentAccount()
  const { id } = await context.params
  return { account, id: idSchema.safeParse(id) }
}
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { account, id } = await identity(context)
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!id.success) return NextResponse.json({ error: "Target not found." }, { status: 404 })
  try {
    const body = await request.json()
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Check the target details." }, { status: 400 })
    const row = typeof body.completed === "boolean"
      ? await setPersonalTargetCompletion(account._id.toString(), id.data, body.completed)
      : await updatePersonalTarget(account._id.toString(), id.data, body)
    return row ? NextResponse.json({ ...row.toObject(), _id: String(row._id) }) : NextResponse.json({ error: "Target not found." }, { status: 404 })
  } catch (error) {
    if (error instanceof Error && (error.name === "ZodError" || error instanceof SyntaxError)) return NextResponse.json({ error: "Check the target details." }, { status: 400 })
    return NextResponse.json({ error: "The target could not be updated." }, { status: 500 })
  }
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { account, id } = await identity(context)
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!id.success) return NextResponse.json({ error: "Target not found." }, { status: 404 })
  const row = await deletePersonalTarget(account._id.toString(), id.data)
  return row ? new Response(null, { status: 204 }) : NextResponse.json({ error: "Target not found." }, { status: 404 })
}
