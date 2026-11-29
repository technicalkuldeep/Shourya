import { MockWorkspace } from "@/components/performance/mock-workspace"
import { HistoricalCalendar } from "@/components/performance/calendar"
import { ActivityAnalytics } from "@/components/performance/activity-analytics"
import Link from "next/link"
import { DailyTargets, MyExaminations, SimpleSyllabus, TargetOverview } from "@/components/preparation/target-workspaces"
import { notFound } from "next/navigation"
import { groups } from "@/config/navigation"
import { requireAccount } from "@/lib/auth/guards"
import { AnalyticsWorkspace, ExamsWorkspace, PlannerWorkspace, ResourceWorkspace, SyllabusWorkspace } from "@/components/preparation/workspaces"

export default async function ModulePage({ params, searchParams }: { params: Promise<{ module: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAccount()
  const { module } = await params
  const query = Object.fromEntries(Object.entries(await searchParams).filter(([, value]) => typeof value === "string"))
  if (module === "exams") return query.advanced ? <ExamsWorkspace /> : <MyExaminations />
  if (module === "syllabus") return query.advanced || query.view ? <SyllabusWorkspace query={query} /> : <SimpleSyllabus subject={query.subject} />
  if (module === "planner") return query.advanced || query.view ? <PlannerWorkspace query={query} /> : <DailyTargets day={query.day} chapter={query.chapter} all={query.all === "1"} />
  if (module === "journal") return query.advanced ? <PlannerWorkspace query={query} journal /> : <HistoricalCalendar month={query.month} day={query.day} historical={query.period === "all"} />
  if (module === "mocks") return <MockWorkspace query={query} />
  if (module === "analytics" && query.view === "activity") return <ActivityAnalytics query={query} />
  if (module === "analytics") return query.advanced ? <AnalyticsWorkspace query={query} /> : <TargetOverview mode="progress" />
  if (module === "resources") return <ResourceWorkspace query={query} />
  const item = groups.flatMap(group => group.items).find(item => item.slug === module && item.slug !== "settings")
  if (!item) notFound()
  return <><header className="page-heading"><h1>{item.label}</h1><p>{item.description}</p></header>
    <section className="surface empty large-empty">
      <item.icon size={27} /><h2>{item.label} opens in a later phase</h2><p>Your workspace will show this information once the module is available.</p>
      <Link className="text-link" href="/dashboard">Back to overview</Link>
    </section></>
}



