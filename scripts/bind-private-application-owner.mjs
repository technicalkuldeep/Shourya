import mongoose from "mongoose"
import { writeFile } from "node:fs/promises"

const email = "web3kuldeep@gmail.com"
if (process.env.SHOURYA_E2E || process.env.MONGODB_DB_NAME !== "shourya" || process.env.ADMIN_EMAIL !== email) {
  console.error("Owner binding requires the configured Shourya owner account and database.")
  process.exit(1)
}
try {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "shourya", serverSelectionTimeoutMS: 5000 })
  const candidates = await mongoose.connection.collection("users").find({
    email, role: "ADMIN", authMethod: { $ne: "password" },
    googleId: { $type: "string", $nin: [""], $not: /^local:/ },
  }, { projection: { _id: 1 } }).limit(2).toArray()
  if (candidates.length !== 1) throw new Error("unverified")
  await writeFile(".private-applications-owner.json", JSON.stringify({ enabled: true, email, id: candidates[0]._id.toString() }) + "\n", { flag: "wx" })
  console.log("Verified one trusted owner and saved the local development binding.")
} catch (error) {
  console.error(error.code === "EEXIST" ? "The local binding already exists. No changes were made." : "The owner could not be bound to a unique trusted account.")
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
