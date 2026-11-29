import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import mongoose from "mongoose"

const config = JSON.parse(readFileSync(new URL("../src/config/phase21.json", import.meta.url), "utf8").replace(/^\uFEFF/, ""))
const owner = "catalogue"
const stable = value => createHash("sha256").update("shourya.phase21." + value).digest("hex").slice(0, 24)
const normalized = value => String(value ?? "").normalize("NFKC").trim().toLowerCase().replace(/[^a-z0-9]+/g, "")
const mode = process.argv[2] ?? "--preview"

export function planCatalogue(existing) {
  const additions = []
  const reused = []
  const rows = [...existing]
  function ensure(kind, token, name, scope, data, order, identity, fields = {}) {
    const id = stable(token)
    const match = rows.filter(row => row.kind === kind && (row.id === id || identity(row)))
    if (match.length > 1) throw new Error("Duplicate catalogue identity: " + token)
    if (match.length) {
      reused.push(match[0])
      return match[0].id
    }
    const now = new Date()
    const row = { owner, kind, scope: kind === "mapping" ? scope + ":" : scope, id, key: kind === "mapping" ? fields.chapter : name.trim().replace(/\s+/g, " ").normalize("NFKC").toLowerCase(), name, data, order, parent: "", chapter: "", day: "", archived: false, revision: 1, createdAt: now, updatedAt: now, ...fields }
    additions.push(row)
    rows.push(row)
    return id
  }

  const subjectIds = config.subjects.map(({ name }, index) =>
    ensure("subject", "subject-" + index, name, "", {}, index, row => [name, ...(index === 0 ? ["Maths", "Math"] : index === 2 ? ["GK"] : [])].some(alias => normalized(alias) === normalized(row.name))))
  const [math, reasoning, gk, english] = subjectIds
  const examConfig = [
    ["AFCAT", "Air Force Common Admission Test", subjectIds, "garuda", config.afcatNotice, ["Numerical Ability", "Reasoning and Military Aptitude Test", "General Awareness", "Verbal Ability in English"]],
    ["CDS", "Combined Defence Services Examination", [math, gk, english], "ima", config.cdsSyllabus, ["Elementary Mathematics", "General Knowledge", "English"]],
  ]
  const exams = examConfig.map(([name, description, subjects, cover, reference, labels], index) =>
    ensure("exam", name, name, "", { description, subjects, cover, reference, officialSubjects: Object.fromEntries(subjects.map((id, i) => [id, labels[i]])) }, index,
      row => [name, description, ...(index === 1 ? ["Combined Defence Services", "CDSE"] : [])].some(alias => normalized(alias) === normalized(row.name))))
  const sessions = [
    [0, "AFCAT 01/2027", "2027-01-31", "2026-11-12", "2026-12-11", "Officially announced", config.afcatNotice],
    [0, "AFCAT 02/2027", "", "", "", "To be announced", ""],
    [1, "CDS I 2027", "2027-04-11", "2026-12-02", "2026-12-22", "UPSC calendar · subject to alteration", config.upscCalendar],
    [1, "CDS II 2027", "2027-09-19", "2027-05-12", "2027-06-01", "UPSC calendar · subject to alteration", config.upscCalendar],
  ]
  sessions.forEach(([i, name, date, opens, closes, status, reference], order) => {
    const exam = exams[i]
    ensure("exam-session", name, name, exam, { exam, date, opens, closes, status, reference, ...(i === 1 ? { notification: opens } : {}) }, order,
      row => row.data.exam === exam && normalized(row.name) === normalized(name), { parent: exam })
  })
  const cds = exams[1]
  for (const [order, name, subjects] of [[0, "IMA / INA / AFA", [math, gk, english]], [1, "OTA", [gk, english]]]) {
    ensure("variant", "cds-" + order, name, cds, { exam: cds, subjects }, order, row => row.data.exam === cds && normalized(row.name) === normalized(name), { parent: cds })
  }
  ensure("template", "default", "Default preparation checklist", "", {
    phase21Default: true, subjects: [], activities: config.activities.map(([key, name]) => ({ key, name, type: "binary", weight: 1, target: 1, enabled: true, optional: false, description: "" })),
  }, 0, row => row.data.phase21Default === true)
  config.subjects.forEach(({ chapters }, subjectIndex) => {
    const subject = subjectIds[subjectIndex]
    chapters.forEach((name, index) => {
      const chapter = ensure("chapter", "chapter-" + subjectIndex + "-" + index, name, subject,
        { subject, ...(name === "Elementary Geometry" ? { examAvailability: { AFCAT: false, CDS: true } } : {}), ...(name.startsWith("TSD ") ? { aliases: "Time, Speed and Distance" } : {}) }, index,
        row => row.data.subject === subject && normalized(row.name) === normalized(name), { parent: subject })
      const afcat = subjectIndex !== 0 || ![17, 19, 20, 21, 23].includes(index)
      const cds = subjectIndex !== 1 && (subjectIndex !== 0 || ![0, 2, 17].includes(index))
      for (const [examIndex, applies] of [afcat, cds].entries()) {
        if (!applies) continue
        const exam = exams[examIndex]
        ensure("mapping", "mapping-" + examIndex + "-" + subjectIndex + "-" + index, examConfig[examIndex][0] + " · " + name, exam,
          { exam, chapter, variant: "", reference: examIndex ? config.cdsSyllabus : config.afcatNotice }, index,
          row => row.data.exam === exam && row.data.chapter === chapter && !row.data.variant, { chapter, parent: exam })
      }
    })
  })
  config.reasoningLinks.forEach(([key, resourceType, name, url], index) =>
    ensure("shared", "reasoning-" + key, name, reasoning, { subject: reasoning, resourceType, url, seedRole: key }, index,
      row => row.data.subject === reasoning && !row.chapter && (row.data.seedRole === key || row.data.url === url || normalized(row.name) === normalized(name))))
  return { additions, reused }
}

async function main() {
  if (!["--preview", "--apply", "--verify"].includes(mode)) throw new Error("Choose --preview, --apply or --verify.")
  if (process.env.MONGODB_DB_NAME !== "shourya" || !process.env.MONGODB_URI) throw new Error("Expected the explicitly configured shourya database.")
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "shourya", autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 7000 })
  if (mongoose.connection.name !== "shourya") throw new Error("Unexpected database.")
  const collection = mongoose.connection.db.collection("preparations")
  const read = () => collection.find({ owner }).toArray()
  const existing = await read()
  const { additions, reused } = planCatalogue(existing)
  const counts = rows => Object.fromEntries([...new Set(rows.map(row => row.kind))].map(kind => [kind, rows.filter(row => row.kind === kind).length]))
  console.log(JSON.stringify({ mode, database: "shourya", existing: counts(existing), reused: counts(reused), plannedInserts: counts(additions) }, null, 2))
  if (mode === "--apply") {
    for (const row of additions) {
      await collection.updateOne({ id: row.id, owner }, { $setOnInsert: row }, { upsert: true })
    }
  }
  if (mode !== "--preview") {
    const persisted = planCatalogue(await read())
    if (persisted.additions.length) throw new Error("Catalogue verification found missing records.")
    const chapterCounts = Object.fromEntries(persisted.reused.filter(row => row.kind === "subject").map(subject => [
      subject.name, persisted.reused.filter(row => row.kind === "chapter" && row.data.subject === subject.id).length,
    ]))
    const resourceMatches = config.reasoningLinks.map(([role, , , url]) => ({
      role, exactSuppliedUrl: persisted.reused.some(row => row.kind === "shared" && row.data.url === url && !row.archived),
    }))
    console.log(JSON.stringify({ verified: counts(persisted.reused), archivedMatches: persisted.reused.filter(row => row.archived).length, chapterCounts, resourceMatches }))
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main()
  } catch (error) {
    const safe = error.name === "Error" ? /^(Duplicate catalogue identity: [\w-]+|Expected the explicitly configured shourya database\.|Unexpected database\.|Catalogue verification found missing records\.|Choose --preview, --apply or --verify\.)$/.exec(error.message)?.[0] : undefined
    console.error(safe ?? "Catalogue operation failed (" + (error.code === 11000 ? "duplicate key" : "database or configuration error") + ").")
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}



