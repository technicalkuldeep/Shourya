import "server-only"
import { connectDatabase } from "@/lib/database/connect"
import { PersonalTarget } from "@/models/personal-target"
import { ownedTargetFilter, personalTargetInput, targetDateFilter } from "@/lib/preparation/personal-targets"
export async function listPersonalTargets(userId: string, targetDate: string) {
  await connectDatabase()
  return PersonalTarget.find(targetDateFilter(userId, targetDate)).sort({ createdAt: 1, _id: 1 }).lean()
}
export async function createPersonalTarget(userId: string, input: unknown) {
  await connectDatabase()
  const value = personalTargetInput.parse(input)
  return PersonalTarget.create({ ...value, userId, completed: false, completedAt: null })
}
export async function updatePersonalTarget(userId: string, id: string, input: unknown) {
  await connectDatabase()
  const value = personalTargetInput.parse(input)
  return PersonalTarget.findOneAndUpdate(ownedTargetFilter(userId, id), { $set: value }, { new: true, runValidators: true })
}
export async function setPersonalTargetCompletion(userId: string, id: string, completed: boolean) {
  await connectDatabase()
  return PersonalTarget.findOneAndUpdate(ownedTargetFilter(userId, id), { $set: { completed, completedAt: completed ? new Date() : null } }, { new: true })
}
export async function deletePersonalTarget(userId: string, id: string) {
  await connectDatabase()
  return PersonalTarget.findOneAndDelete(ownedTargetFilter(userId, id))
}
