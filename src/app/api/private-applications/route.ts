import { applicationOwner } from "@/lib/applications/guard"
import { privateHeaders } from "@/lib/applications/store"

export async function GET() {
  if (!await applicationOwner()) return new Response(null, { status: 404, headers: privateHeaders })
  return Response.json({ available: true }, { headers: privateHeaders })
}
