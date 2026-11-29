import { notFound } from "next/navigation"
import { PreparationOverview } from "@/components/performance/overview"

export default async function OverviewConcept({ searchParams }: { searchParams: Promise<{ concept?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound()
  const { concept } = await searchParams
  return <main className="concept-workspace"><PreparationOverview illustrative concept={concept === "productivity" ? "productivity" : "editorial"} /></main>
}
