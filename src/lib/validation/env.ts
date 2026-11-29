import { z } from "zod"

const schema = z.object({
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  MONGODB_DB_NAME: z.literal("shourya"),
  AUTH_GOOGLE_ID: z.string().min(1),
  AUTH_GOOGLE_SECRET: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  AUTH_URL: z.url().refine(value => /^https?:\/\//.test(value)),
  ADMIN_EMAIL: z.email().transform(value => value.toLowerCase()),
})

export function validateEnvironment(values: Record<string, string | undefined>) {
  const result = schema.safeParse(values)
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join("."))
    throw new Error("Invalid server configuration for " + fields.join(", "))
  }
  return result.data
}
