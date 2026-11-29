import { vaultEnabled } from "@/lib/applications/guard"
import { ApplicationsWorkspace } from "@/components/applications/workspace"
import { privateRows } from "@/lib/applications/store"

export const dynamic = "force-dynamic"
export const metadata = { title: "Exam Applications", robots: { index: false, follow: false }, referrer: "no-referrer" }

export default async function ApplicationsPage() {
  const { rows, today, scope } = await privateRows()
  return <ApplicationsWorkspace key={scope} rows={rows} today={today} scope={scope} credentialsEnabled={vaultEnabled()} />
}
