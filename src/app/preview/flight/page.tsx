import { notFound } from "next/navigation"
import { FlightLanding } from "@/components/landing/flight"

export default async function FlightPreview({ searchParams }: { searchParams: Promise<{ concept?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound()
  return <FlightLanding cut={(await searchParams).concept === "cut"} />
}
