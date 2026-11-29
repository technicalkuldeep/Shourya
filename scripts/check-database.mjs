import mongoose from "mongoose"

if (process.env.MONGODB_DB_NAME !== "shourya" || !process.env.MONGODB_URI) {
  console.error("Invalid Shourya database configuration")
  process.exit(1)
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME, serverSelectionTimeoutMS: 7000, autoIndex: false, autoCreate: false })
  if (mongoose.connection.name !== "shourya") throw new Error("Unexpected database")
  await mongoose.connection.db.command({ ping: 1 })
  console.log("PASS: MongoDB ping using the explicitly selected shourya database")
} catch (error) {
  const reason = error?.cause?.code ?? error?.code ?? error?.name
  console.error("FAIL: shourya MongoDB ping (" + (typeof reason === "number" || /^[\w-]+$/.test(String(reason)) ? reason : "connection error") + ")")
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
