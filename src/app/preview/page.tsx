import { notFound } from "next/navigation"
import { Shell } from "@/components/layouts/shell"
import { Overview } from "@/components/dashboard/overview"

export const metadata = { title: "Development preview" }

export default async function Preview() {
  if (process.env.NODE_ENV !== "development") notFound()
  const { previewData } = await import("./data")
  return <Shell name="Preview" preview><Overview name="Aspirant" timezone="Asia/Kolkata" data={previewData} /></Shell>
}
