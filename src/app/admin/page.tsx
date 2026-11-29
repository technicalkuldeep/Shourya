import Link from "next/link"
import { SimpleAdmin, primaryAdmin } from "@/components/preparation/simple-admin"
import { Shell } from "@/components/layouts/shell"
import { requireAdministrator } from "@/lib/auth/guards"
import { catalog, type CatalogKind } from "@/config/preparation"
import { isCatalogKind } from "@/services/preparation/catalogue"
import { preparationStore, listRecords, sharedOwner } from "@/services/preparation/store"
import { CatalogueNav, CatalogueEditor, Archive, IllustrationGallery, ImportChapters } from "@/components/preparation/catalogue"

export const metadata = { title: "Administration" }

export default async function Admin({ searchParams }: { searchParams: Promise<{ section?: string; page?: string; q?: string; subject?: string }> }) {
  const account = await requireAdministrator()
  const params = await searchParams
  const section = typeof params.section === "string" ? params.section : "overview"
  if (Object.hasOwn(primaryAdmin, section)) return <Shell name={account.name} admin><header className="page-heading"><h1>Administration</h1></header><SimpleAdmin section={section as keyof typeof primaryAdmin} subjectId={params.subject} /></Shell>
  const kind = isCatalogKind(section) ? section : null
  const page = Math.min(1000, Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1))
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : ""
  const db = await preparationStore()
  const choices = kind || section === "import" ? Object.fromEntries(await Promise.all(Object.keys(catalog).map(async key =>
    [key, await listRecords(sharedOwner, { kind: key, archived: false }, 500)]))) : {}
  const where = { owner: sharedOwner, kind, ...(query ? { name: { $regex: query.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {}) }
  const rows = kind ? await db.find(where).sort({ order: 1, id: 1 }).skip((page - 1) * 25).limit(26).lean() : []
  const totals = !kind && section !== "import" ? await db.aggregate<{ _id: CatalogKind; count: number }>([
    { $match: { owner: sharedOwner, archived: false } }, { $group: { _id: "$kind", count: { $sum: 1 } } },
  ]) : []
  const href = (number: number) => "/admin?" + new URLSearchParams({ section, page: String(number), q: query })

  return <Shell name={account.name} admin><header className="page-heading"><h1>Administration</h1><p>Manage the shared preparation catalogue.</p></header>
    <div className="admin-grid"><div><Link href="/admin" className="text-link">Back to administration</Link><CatalogueNav current={section} /></div><div className="prep-stack">
      {section === "import" ? <ImportChapters choices={choices} /> : kind ? <>
        <section className="surface prep-panel"><h2>{catalog[kind]}</h2>
          {kind === "illustration" && <><p>Choose local artwork or a licensed HTTPS image. Persistent uploads require object storage.</p><IllustrationGallery /></>}
          <details className="prep-disclosure"><summary>Create record</summary><CatalogueEditor kind={kind} choices={choices} /></details>
          <form className="prep-search"><input type="hidden" name="section" value={kind} /><label>Search<input name="q" defaultValue={query} /></label><button className="secondary-button">Filter</button></form>
          {!rows.length && <p>No records found.</p>}
          {rows.slice(0, 25).map(record => <details className="prep-disclosure" key={record.id}>
            <summary>{record.name} <small>{record.archived ? "Archived" : kind !== "chapter" ? "Order " + record.order : ""}{kind === "template" ? " · v" + record.revision : ""}</small></summary>
            <CatalogueEditor kind={kind} record={record} choices={choices} /><Archive kind={kind} record={record} />
          </details>)}
          <nav className="prep-links" aria-label="Catalogue pagination">{page > 1 && <Link href={href(page - 1)}>Previous</Link>}{rows.length > 25 && <Link href={href(page + 1)}>Next</Link>}</nav>
        </section>
      </> : <section className="surface prep-panel"><h2>Catalogue overview</h2><p>Create an examination and subject, then add or import the chapters you actually study.</p>
        <dl className="prep-stats">{Object.entries(catalog).map(([key, label]) => <div key={key}><dt><Link href={"/admin?section=" + key}>{label}</Link></dt><dd>{totals.find(item => item._id === key)?.count ?? 0}</dd></div>)}</dl>
      </section>}
    </div></div>
  </Shell>
}


