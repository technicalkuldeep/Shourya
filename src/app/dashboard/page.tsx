import { TargetOverview } from "@/components/preparation/target-workspaces"
import LegacyOverview from "@/components/preparation/legacy-overview"

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ advanced?: string }> }) {
  const { advanced } = await searchParams
  return advanced === "1" ? <LegacyOverview /> : <TargetOverview />
}
