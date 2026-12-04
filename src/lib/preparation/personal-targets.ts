import { z } from "zod"

export function dailyProgress(academicDone: number, academicTotal: number, personalDone: number, personalTotal: number) {
  const done = academicDone + personalDone
  const total = academicTotal + personalTotal
  return { done, total, percent: total ? Math.round(done / total * 100) : 0 }
}

export const personalTargetInput = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional().default(""),
  targetDate: z.iso.date(),
})

export const targetDateFilter = (userId: string, targetDate: string) => ({ userId, targetDate })
export const ownedTargetFilter = (userId: string, targetId: string) => ({ _id: targetId, userId })
