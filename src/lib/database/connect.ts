import "server-only"
import mongoose from "mongoose"
import { env } from "@/lib/env"

const cache = globalThis as typeof globalThis & { shouryaConnection?: Promise<typeof mongoose> }

export function connectDatabase() {
  const configuration = env()
  cache.shouryaConnection ??= mongoose.connect(configuration.MONGODB_URI, {
    dbName: configuration.MONGODB_DB_NAME,
    serverSelectionTimeoutMS: 5000,
  }).catch(() => {
    delete cache.shouryaConnection
    throw new Error("Shourya database unavailable")
  })
  return cache.shouryaConnection
}
