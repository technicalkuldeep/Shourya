import { notFound } from "next/navigation"
import { LandingPage } from "@/components/landing/page"

export default async function LandingConcept({ searchParams }: { searchParams: Promise<{ concept?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound()
  const { concept } = await searchParams
  return <LandingPage concept={concept === "editorial" || concept === "showcase" ? concept : "productivity"} />
}
