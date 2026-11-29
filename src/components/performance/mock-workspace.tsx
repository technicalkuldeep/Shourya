import { sharedOwner } from "@/services/preparation/store"
import Link from "next/link"
import { mockRecords, performanceWorkspace } from "@/services/preparation/performance"
import { ratio, testTypes, providers, weightedAccuracy } from "@/lib/preparation/performance"
import { MockControls, MockScore } from "./mock-form"
import { TrendChart } from "./trend"
import { ClipboardList } from "lucide-react"

export async function MockWorkspace({ query }: { query: Record<string, string | undefined> }) {
  const ws = await performanceWorkspace()
  const exam = query.exam === "all" ? "" : ws.exams.find(row => row.id === query.exam)?.id ?? ws.active?.id ?? ""
  const type = testTypes.find(item => item === query.type) ?? "Full-length"
  const historical = query.history === "all"
  const rows = (await mockRecords(ws.owner, { exam, start: historical ? undefined : ws.preparationStart })).filter(row => row.type === type && (!query.provider || row.provider === query.provider))
  const form = { exams: ws.exams.map(({ id, name }) => ({ id, name })), active: ws.active?.id ?? "", activeVariant: ws.variant?.id,
    today: ws.today, options: ws.options, variants: ws.variants.map(({ id, name, data }) => ({ id, name, exam: String(data.exam) })) }
  const currentPage = Math.min(Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1), Math.max(1, Math.ceil(rows.length / 20)))
  const visible = rows.slice((currentPage - 1) * 20, currentPage * 20)
  const pageHref = (page: number) => "/dashboard/mocks?" + new URLSearchParams({ exam: exam || "all", type, provider: query.provider ?? "", page: String(page), ...(historical ? { history: "all" } : {}) })
  const accuracy = weightedAccuracy(rows)
  const latest = rows[0]
  const best = latest ? Math.max(...rows.filter(row => row.exam === latest.exam && row.variant === latest.variant && row.subject === latest.subject &&
    (row.type !== "Chapter" || row.chapters.length === latest.chapters.length && row.chapters.every(id => latest.chapters.includes(id))))
    .map(row => ratio(row.obtained, row.maximum) ?? 0)) : null
  const chron = [...rows].reverse()
  const measures = [
    { name: "Score %", points: chron.map(row => ({ label: row.day, value: ratio(row.obtained, row.maximum) })) },
    { name: "Accuracy %", points: chron.map(row => ({ label: row.day, value: ratio(row.correct, row.attempted) })) },
    { name: "Marks", points: chron.map(row => ({ label: row.day, value: row.obtained })) },
    { name: "Attempts", points: chron.map(row => ({ label: row.day, value: row.attempted })) },
  ]
  const chapterNames = new Map(ws.library.chapters.map(row => [row.id, row.name]))
  const archivedIds = [...new Set(rows.flatMap(row => row.chapters).filter(id => !chapterNames.has(id)))]
  if (archivedIds.length) {
    const archived = await ws.db.find({ owner: sharedOwner, kind: "chapter", id: { $in: archivedIds } }).select({ id: 1, name: 1 }).lean()
    for (const row of archived) chapterNames.set(row.id, row.name)
  }
  const detailed = new Map<string, { percentages: number[]; name: string }>()
  for (const row of rows) {
    const scores = row.breakdown?.length ? row.breakdown : row.type === "Subject" && row.subject ? [{ ref: row.subject, obtained: row.obtained, maximum: row.maximum }]
      : row.type === "Chapter" && row.chapters.length === 1 ? [{ ref: row.chapters[0], obtained: row.obtained, maximum: row.maximum }] : []
    for (const score of scores) {
      const name = chapterNames.get(score.ref) ?? ws.library.subjects.find(item => item.id === score.ref)?.name ?? "Archived chapter or subject"
      const group = detailed.get(score.ref) ?? { percentages: [], name }
      group.percentages.push(score.obtained / score.maximum * 100)
      detailed.set(score.ref, group)
    }
  }
  return <div className="intel-workspace">
    <header className="intel-heading"><div><small>Performance</small><h1>Mock Tests</h1><p>Log scores from the tests you take on other platforms.</p></div><MockControls {...form} /></header>
    {ws.preparationStart && <Link className="text-link" href={historical ? "/dashboard/mocks" : pageHref(1) + "&history=all"}>{historical ? "Current preparation period" : "All mock history"}</Link>}
    <form className="intel-filters">{historical && <input type="hidden" name="history" value="all" /> }
      <label>Examination<select name="exam" defaultValue={exam || "all"}><option value="all">All examinations</option>{ws.exams.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      <label>Test type<select name="type" defaultValue={type}>{testTypes.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Provider<select name="provider" defaultValue={query.provider ?? ""}><option value="">All providers</option>{providers.map(item => <option key={item}>{item}</option>)}</select></label>
      <button className="secondary-button compact-control">Apply filters</button>
    </form>
    <dl className="intel-metrics"><div><dt>Tests recorded</dt><dd>{rows.length}</dd></div><div><dt>Latest score</dt><dd>{latest ? ratio(latest.obtained, latest.maximum) + "%" : "—"}</dd></div><div><dt>Best comparable</dt><dd>{best === null ? "—" : best + "%"}</dd></div><div><dt>Weighted accuracy</dt><dd>{accuracy === null ? "—" : accuracy + "%"}</dd><small>{rows.filter(row => typeof row.correct === "number" && row.attempted > 0).length} tests with counts</small></div></dl>
    <TrendChart title="Results over time" measures={measures} />
    {!!detailed.size && <section className="intel-segment"><h2>{type === "Chapter" ? "Chapter" : "Subject"} performance</h2>{[...detailed.entries()].map(([id, group]) => {
      const mean = group.percentages.reduce((sum, value) => sum + value, 0) / group.percentages.length
      return <div className="intel-score-row" key={id}><span>{group.name}</span><strong>{mean.toFixed(1)}%</strong><small>{group.percentages.length} results</small></div>
    })}</section>}
    <section className="intel-segment"><h2>Test history</h2><p className="intel-calendar-key">{rows.reduce((sum, row) => sum + row.attempted, 0)} questions attempted in this selection</p>{!rows.length && <p className="intel-empty"><ClipboardList size={20} /> No matching tests. Use Record test to enter a result.</p>}
      {visible.map(row => <details className="intel-test" key={row.id}><summary><span><strong>{row.title}</strong><small>{row.provider === "Other" ? row.customProvider : row.provider} · {row.type} · {row.day}</small></span><MockScore row={row} /></summary>
        <div className="intel-test-details"><p>{row.attempted} attempted · Accuracy {ratio(row.correct, row.attempted) ?? "—"}{ratio(row.correct, row.attempted) !== null && "%"} · Attempt rate {ratio(row.attempted, row.total) ?? "—"}{ratio(row.attempted, row.total) !== null && "%"}</p>
        {!!row.chapters.length && <p>{row.chapters.map(id => chapterNames.get(id) ?? "Archived chapter").join(" · ")}</p>}
        {row.remarks && <p>{row.remarks}</p>}<div className="prep-links"><MockControls {...form} row={row} /></div></div>
      </details>)}
      {rows.length > 20 && <nav className="prep-links" aria-label="Test history pages">{currentPage > 1 && <Link className="text-link" href={pageHref(currentPage - 1)}>Previous tests</Link>}{currentPage * 20 < rows.length && <Link className="text-link" href={pageHref(currentPage + 1)}>Next tests</Link>}</nav>}
    </section>
  </div>
}





