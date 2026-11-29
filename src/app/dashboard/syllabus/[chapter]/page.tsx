import { SimpleChapter } from "@/components/preparation/target-workspaces"
import { ChapterWorkspace } from "@/components/preparation/workspaces"

export default async function ChapterPage({ params, searchParams }: { params: Promise<{ chapter: string }>; searchParams: Promise<{ view?: string; page?: string; advanced?: string }> }) {
  const { chapter } = await params
  const { view, page, advanced } = await searchParams
  if (!view && !advanced) return <SimpleChapter chapterId={chapter} />
  return <ChapterWorkspace chapterId={chapter} view={typeof view === "string" ? view : undefined} query={{ page: typeof page === "string" ? page : undefined }} />
}

