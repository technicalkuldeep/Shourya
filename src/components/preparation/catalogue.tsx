import Link from "next/link"
import Image from "next/image"
import type { PreparationRecord } from "@/models/preparation"
import { artworkKeys, catalog, type CatalogKind } from "@/config/preparation"
import { fields, type CatalogField } from "@/config/catalog-fields"
import { catalogAction } from "@/app/admin/catalog-actions"
import { ImportPreview, SaveForm } from "./forms"
import type { Activity } from "@/lib/preparation/rules"

type Choices = Partial<Record<CatalogKind, PreparationRecord[]>>

export function IllustrationGallery() {
  return <details className="prep-disclosure">
    <summary>Browse built-in artwork</summary>
    <div className="prep-art-library">{artworkKeys.map(key => <figure key={key}>
      <Image src={"/images/chapters/editorial/" + key + ".webp"} alt="" width={200} height={140} />
      <figcaption>{key}</figcaption>
    </figure>)}</div>
  </details>
}

function SelectField({ field, value, choices }: { field: CatalogField; value?: unknown; choices: Choices }) {
  const options = field.ref ? (choices[field.ref] ?? []).map(record => [record.id, record.name]) : (field.options ?? []).map(value => [value, value])
  const multiple = field.kind === "many"
  return <label>{field.label}<select name={field.key} multiple={multiple} required={field.required}
    defaultValue={multiple ? (value as string[] ?? []) : String(value ?? "")}>
    {!multiple && <option value="">Chooseâ€¦</option>}
    {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </select></label>
}

export function CatalogueEditor({ kind, record, choices }: { kind: CatalogKind; record?: PreparationRecord; choices: Choices }) {
  return <SaveForm action={catalogAction} label={record ? "Save changes" : "Create record"}>
    <input type="hidden" name="kind" value={kind} />
    {record && <><input type="hidden" name="id" value={record.id} /><input type="hidden" name="revision" value={record.revision} /></>}
    <label>Name<input name="name" defaultValue={record?.name} required maxLength={150} /></label>
    {kind !== "chapter" && <label>Display order<input type="number" name="order" min={0} max={1000000} defaultValue={record?.order ?? 0} required /></label>}
    <label>{kind === "mapping" ? "Relevance and notes" : "Description"}<textarea name="description" rows={3} defaultValue={String(record?.data.description ?? "")} /></label>
    {fields[kind].map(field => {
      const value = record?.data[field.key]
      if (field.ref || field.options) return <SelectField key={field.key} field={field} value={value} choices={choices} />
      if (field.key === "activities") {
        const text = (value as Activity[] | undefined)?.map(item => [item.name, item.type, item.weight, item.target, item.optional ? "optional" : "required", item.description].join(" | ")).join("\n")
        return <label key={field.key}>Activities<textarea name="activities" rows={6} defaultValue={text} required />
          <small>One row per activity. Name | type | weight | target | required/optional | description. Types are binary, lectures, questions, pages, percentage and target.</small></label>
      }
      return <label key={field.key}>{field.label}{field.kind === "area"
        ? <textarea rows={3} name={field.key} defaultValue={String(value ?? "")} required={field.required} />
        : <input type={field.kind === "url" ? "url" : field.kind === "number" ? "number" : field.kind === "date" ? "date" : "text"} name={field.key} defaultValue={String(value ?? "")} min={field.kind === "number" ? 0 : undefined} step={field.kind === "number" ? "any" : undefined} required={field.required} />}</label>
    })}
  </SaveForm>
}

export function Archive({ kind, record }: { kind: CatalogKind; record: PreparationRecord }) {
  return <SaveForm className="prep-inline" action={catalogAction} label={record.archived ? "Restore" : "Archive"}>
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={record.id} />
    <input type="hidden" name="intent" value={record.archived ? "restore" : "archive"} />
  </SaveForm>
}

export function ImportChapters({ choices }: { choices: Choices }) {
  return <section className="surface prep-panel"><h2>Import chapters</h2><p>Edit the pasted lines before submitting. Names are checked within the selected subject, including archived chapters.</p>
    <SaveForm action={catalogAction} label="Import chapters">
      <input type="hidden" name="kind" value="import" />
      {fields.chapter.filter(field => ["subject", "category", "template", "illustration"].includes(field.key)).map(field => <SelectField key={field.key} field={field} choices={choices} />)}
      <SelectField field={{ key: "exam", label: "Applicable examinations", kind: "many", ref: "exam" }} choices={choices} />
      <label>Duplicate handling<select name="duplicates">
        <option value="skip">Skip existing chapters</option>
        <option value="map">Add missing exam mappings to existing chapters</option>
      </select></label>
      <ImportPreview />
    </SaveForm>
  </section>
}

export function CatalogueNav({ current }: { current: string }) {
  return <nav className="surface admin-nav" aria-label="Catalogue sections">
    {[["overview", "Overview"], ...Object.entries(catalog), ["import", "Bulk import"]].map(([key, label]) =>
      <Link key={key} href={"/admin?section=" + key} aria-current={current === key ? "page" : undefined}>{label}</Link>)}
  </nav>
}

