import mongoose from "mongoose"
import { readFile, writeFile } from "node:fs/promises"

const email = "web3kuldeep@gmail.com"
const start = "2026-11-30"
const timezone = "Asia/Kolkata"
const mode = process.argv[2]
if (process.env.SHOURYA_E2E || process.env.MONGODB_DB_NAME !== "shourya" || process.env.ADMIN_EMAIL !== email ||
  !["--dry-run", "--apply", "--verify"].includes(mode)) {
  console.error("An explicitly configured Shourya owner database and operation are required.")
  process.exit(1)
}

const reference = [
  ["AFCAT II 2026", "AFCAT 2 2026", "AFCAT 02 2026"],
  ["CDS II", "CDS 2", "CDS II 2026", "CDS 02 2026"],
  ["SSC"], ["SSC IT", "SSC [SSC(IT)]"], ["SSC [Multiple Role]", "SSC Multiple Roles"],
  ["DSSSB", "D.S.S.S.B"], ["NBEMS"], ["CCRUM", "CCRUM Delhi"], ["Delhi ITMPCG", "ITMPCG"], ["SSC CHSL"],
  ["DU"], ["TGC 145"], ["Railway", "Railways"], ["AFCAT I 2027", "AFCAT 1 2027", "AFCAT 01 2027"],
]
const normalize = name => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
const reportName = ".next-phase21-checkpoint/phase-3.4-owner-order.json"
let stage = "read trusted owner binding"
try {
  const binding = JSON.parse(await readFile(".private-applications-owner.json", "utf8"))
  if (binding.enabled !== true || binding.email !== email || !/^[a-f0-9]{24}$/i.test(binding.id)) throw Error("binding")
  stage = "connect to configured Shourya database"
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "shourya", serverSelectionTimeoutMS: 5000 })
  stage = "verify owner identity and read application metadata"
  const db = mongoose.connection.db
  const identity = {
    _id: new mongoose.Types.ObjectId(binding.id), email, role: "ADMIN", authMethod: { $ne: "password" },
    googleId: { $type: "string", $nin: [""], $not: /^local:/ },
  }
  const candidateFilter = { ...identity }; delete candidateFilter._id
  const candidates = await db.collection("users").find(candidateFilter, { projection: { _id: 1 } }).limit(2).toArray()
  if (candidates.length !== 1 || candidates[0]._id.toString() !== binding.id) throw Error("identity")
  const owner = binding.id
  const records = db.collection("private_exam_applications")
  const rows = await records.find({ owner }, { projection: { _id: 0, id: 1, "fields.name": 1, revision: 1, position: 1 } })
    .sort({ position: 1, createdAt: 1, id: 1 }).toArray()
  const selected = new Set()
  const matches = []
  const unresolved = []
  for (const [label, ...aliases] of reference) {
    const keys = new Set([label, ...aliases].map(normalize))
    const found = rows.filter(row => keys.has(normalize(row.fields.name)))
    if (found.length !== 1 || selected.has(found[0]?.id)) {
      unresolved.push({ requested: label, candidates: found.map(row => row.fields.name) })
      continue
    }
    selected.add(found[0].id)
    matches.push({ requested: label, row: found[0] })
  }
  const unmatched = rows.filter(row => !selected.has(row.id))
  const ordered = [...matches.map(item => item.row), ...unmatched]
  const plan = { owner, snapshot: rows, ordered: ordered.map(row => row.id) }
  if (mode === "--dry-run") await writeFile(reportName, JSON.stringify(plan, null, 2) + "\n")
  if (mode === "--apply") {
    stage = "compare dry-run snapshot and apply owner transaction"
    if (JSON.stringify(JSON.parse(await readFile(reportName, "utf8"))) !== JSON.stringify(plan)) throw Error("changed")
    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        const current = await records.countDocuments({ owner }, { session })
        if (current !== rows.length) throw Error("changed")
        for (const [index, row] of ordered.entries()) {
          const result = await records.updateOne({ owner, id: row.id, revision: row.revision }, { $set: { position: index - rows.length } }, { session })
          if (result.matchedCount !== 1) throw Error("changed")
        }
        if (!(await db.collection("users").updateOne(identity, {
          $set: { preparationStartDate: start, "preferences.timezone": timezone },
        }, { session })).matchedCount) throw Error("identity")
      })
    } finally { await session.endSession() }
  }
  const status = await db.collection("users").findOne(identity, { projection: { preparationStartDate: 1, "preferences.timezone": 1 } })
  const final = await records.find({ owner }, { projection: { _id: 0, "fields.name": 1 } }).sort({ position: 1, createdAt: 1, id: 1 }).toArray()
  console.log(JSON.stringify({
    mode, count: rows.length, preservedCount: final.length,
    matched: matches.map(({ requested, row }) => ({ requested, actual: row.fields.name })),
    unresolved, unmatched: unmatched.map(row => row.fields.name),
    proposed: ordered.map(row => row.fields.name), persisted: final.map(row => row.fields.name),
    preparationStart: status?.preparationStartDate ?? null, timezone: status?.preferences?.timezone ?? null,
  }, null, 2))
} catch {
  console.error("Reconciliation stopped at: " + stage + ". No credentials or database addresses were logged.")
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
