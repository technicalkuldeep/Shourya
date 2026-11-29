import { spawn } from "node:child_process"
import { randomBytes } from "node:crypto"
import { mkdtemp, mkdir, open, writeFile } from "node:fs/promises"
import { relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { once } from "node:events"
import net from "node:net"
import mongoose from "mongoose"
import { hash } from "@node-rs/argon2"

const executable = process.argv[2]
if (!executable) throw new Error("Pass the path to a MongoDB Community mongod executable.")
const scratch = resolve(".next-phase2-fixture")
await mkdir(scratch, { recursive: true })
const dbpath = await mkdtemp(resolve(scratch, "db-"))
const tsconfig = resolve(dbpath, "tsconfig.json")
await writeFile(tsconfig, JSON.stringify({ extends: "../../tsconfig.json" }))
async function freePort() {
  const listener = net.createServer().listen(0, "127.0.0.1")
  await once(listener, "listening")
  const port = listener.address().port
  await new Promise((complete, reject) => listener.close(error => error ? reject(error) : complete()))
  return port
}
const mongoPort = await freePort()
const httpPort = await freePort()
const uri = "mongodb://127.0.0.1:" + mongoPort + "/shourya"
const base = "http://localhost:" + httpPort
const secret = randomBytes(40).toString("hex")
const privateFixture = process.env.SHOURYA_PRIVATE_FIXTURE === "1"
const adminEmail = privateFixture ? "web3kuldeep@gmail.com" : "admin@example.test"
const testPassword = "isolated test passphrase 2026"
const env = {
  ...process.env, SHOURYA_E2E: "isolated-phase2", SHOURYA_TEST_URL: base,
  AUTH_URL: base, AUTH_SECRET: secret, ADMIN_EMAIL: adminEmail,
  MONGODB_URI: uri, MONGODB_DB_NAME: "shourya", AUTH_GOOGLE_ID: "test-only", AUTH_GOOGLE_SECRET: "test-only",
  EMAIL_PROVIDER: "", BREVO_API_KEY: "", EMAIL_FROM: "", EMAIL_OTP_SECRET: "",
  SHOURYA_BUILD_DIR: relative(process.cwd(), resolve(dbpath, "build")).replaceAll("\\", "/"),
  SHOURYA_TSCONFIG: relative(process.cwd(), tsconfig).replaceAll("\\", "/"),
}
const mongo = spawn(resolve(executable), ["--dbpath", dbpath, "--port", String(mongoPort), "--bind_ip", "127.0.0.1", "--wiredTigerCacheSizeGB", "0.25", "--logpath", resolve(dbpath, "mongodb.log")], { windowsHide: true, stdio: "ignore" })
let next
async function eventually(callback) {
  for (let tries = 0; tries < 35; tries++) {
    try { return await callback() } catch (error) { if (tries === 34) throw error }
    await new Promise(done => setTimeout(done, 400))
  }
}
try {
  await eventually(async () => {
    if (mongo.exitCode !== null) throw new Error("Fixture MongoDB exited.")
    await mongoose.connect(uri, { dbName: "shourya", serverSelectionTimeoutMS: 600 })
  })
  const preferences = { timezone: "Asia/Kolkata", theme: "system" }
  const admin = new mongoose.Types.ObjectId()
  const student = new mongoose.Types.ObjectId()
  const other = new mongoose.Types.ObjectId()
  const secondAdmin = new mongoose.Types.ObjectId()
  const impersonator = new mongoose.Types.ObjectId()
  const passwordHash = await hash(testPassword)
  await mongoose.connection.db.collection("users").insertMany([
    { _id: admin, googleId: "isolated-admin", email: adminEmail, role: "ADMIN", authMethod: "google", name: "Fixture Administrator", preferences },
    ...(privateFixture ? [
      { _id: secondAdmin, googleId: "second-administrator", email: "other-admin@example.test", role: "ADMIN", authMethod: "google", name: "Other administrator", preferences },
      { _id: impersonator, googleId: "local:" + impersonator, email: adminEmail, normalizedEmail: adminEmail, role: "USER", authMethod: "password", name: "Separate password account", preferences, emailVerifiedAt: new Date(), sessionVersion: 0, passwordHash },
    ] : []),
    ...[[student, "learner"], [other, "second"]].map(([_id, username]) => ({
      _id, name: String(username), googleId: "local:" + _id, role: "USER", authMethod: "password", username,
      email: username + "@example.test", normalizedEmail: username + "@example.test", emailVerifiedAt: new Date(),
      sessionVersion: 0, passwordHash, preferences,
    })),
  ])
  await mongoose.disconnect()
  Object.assign(env, { SHOURYA_TEST_ADMIN: String(admin), SHOURYA_TEST_STUDENT: String(student), SHOURYA_TEST_OTHER: String(other), SHOURYA_TEST_PASSWORD: testPassword })
  if (privateFixture) Object.assign(env, { SHOURYA_TEST_SECOND_ADMIN: String(secondAdmin), SHOURYA_TEST_IMPERSONATOR: String(impersonator) })
  const preload = "--import=" + pathToFileURL(resolve("scripts/fixture-google-discovery.mjs")).href
  const nextEnv = { ...env, NODE_OPTIONS: [process.env.NODE_OPTIONS, preload].filter(Boolean).join(" ") }
  const fixtureLog = privateFixture ? resolve(dbpath, "next-test.log") : undefined
  const log = fixtureLog ? await open(fixtureLog, "a") : undefined
  try {
    next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "-p", String(httpPort)], {
      env: nextEnv, windowsHide: true, stdio: ["ignore", log?.fd ?? "ignore", log?.fd ?? "ignore"],
    })
  } finally {
    await log?.close()
  }
  if (fixtureLog) env.SHOURYA_TEST_SERVER_LOG = fixtureLog
  await eventually(async () => {
    if (next.exitCode !== null) throw new Error("Fixture Next.js exited.")
    const response = await fetch(base + "/login", { signal: AbortSignal.timeout(1500) })
    if (!response.ok) throw new Error("Fixture application did not become ready.")
  })
  env.SHOURYA_REVIEW_FOLDER = "phase-2/baseline"
  const run = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", ...(process.argv.slice(3).length ? process.argv.slice(3) : ["phase2.spec.ts"])], { env, windowsHide: true, stdio: "inherit" })
  const [code] = await once(run, "exit")
  process.exitCode = code ?? 1
} finally {
  await mongoose.disconnect()
  if (next) {
    if (process.platform === "win32") spawn("taskkill.exe", ["/PID", String(next.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true })
    else next.kill()
  }
  mongo.kill()
}
