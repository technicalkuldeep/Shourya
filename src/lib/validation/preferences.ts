import { z } from "zod"

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  timezone: z.string().min(1).max(80).refine(value => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value })
      return true
    } catch {
      return false
    }
  }, "Choose a valid timezone"),
})
