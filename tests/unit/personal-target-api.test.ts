import { beforeEach, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  currentAccount: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn(), complete: vi.fn(), remove: vi.fn(),
}))
vi.mock("@/lib/auth/guards", () => ({ currentAccount: mocks.currentAccount }))
vi.mock("@/services/personal-targets", () => ({
  listPersonalTargets: mocks.list, createPersonalTarget: mocks.create, updatePersonalTarget: mocks.update,
  setPersonalTargetCompletion: mocks.complete, deletePersonalTarget: mocks.remove,
}))

import { GET, POST } from "@/app/api/personal-targets/route"
import { DELETE, PATCH } from "@/app/api/personal-targets/[id]/route"

const account = (id: string) => ({ _id: { toString: () => id } })
const context = { params: Promise.resolve({ id: "507f1f77bcf86cd799439011" }) }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.currentAccount.mockResolvedValue(account("account-a"))
  mocks.list.mockResolvedValue([])
  mocks.create.mockResolvedValue({ toObject: () => ({ _id: "507f1f77bcf86cd799439011" }) })
  mocks.complete.mockResolvedValue({ toObject: () => ({ _id: "507f1f77bcf86cd799439011" }) })
  mocks.update.mockResolvedValue({ toObject: () => ({ _id: "507f1f77bcf86cd799439011" }) })
  mocks.remove.mockResolvedValue({ _id: "507f1f77bcf86cd799439011" })
})

it("requires a verified account for collection reads and creates", async () => {
  mocks.currentAccount.mockResolvedValue(null)
  expect((await GET(new Request("http://local/api/personal-targets?date=2026-12-04"))).status).toBe(401)
  expect((await POST(new Request("http://local/api/personal-targets", { method: "POST", body: "{}" }))).status).toBe(401)
  expect(mocks.list).not.toHaveBeenCalled()
  expect(mocks.create).not.toHaveBeenCalled()
})

it("uses the session account for date-filtered GET and ignores client ownership on POST", async () => {
  await GET(new Request("http://local/api/personal-targets?date=2026-12-04"))
  expect(mocks.list).toHaveBeenCalledWith("account-a", "2026-12-04")
  await POST(new Request("http://local/api/personal-targets", { method: "POST", body: JSON.stringify({ title: "Study", targetDate: "2026-12-04", userId: "account-b" }) }))
  expect(mocks.create).toHaveBeenCalledWith("account-a", expect.objectContaining({ userId: "account-b" }))
})

it("rejects invalid dates and malformed JSON payloads", async () => {
  expect((await GET(new Request("http://local/api/personal-targets?date=2026-02-30"))).status).toBe(400)
  expect((await POST(new Request("http://local/api/personal-targets", { method: "POST", body: "{" }))).status).toBe(400)
  expect(mocks.list).not.toHaveBeenCalled()
  expect(mocks.create).not.toHaveBeenCalled()
})

it("requires an account for PATCH and DELETE, and returns 404 for missing owned records", async () => {
  mocks.currentAccount.mockResolvedValue(null)
  expect((await PATCH(new Request("http://local", { method: "PATCH", body: JSON.stringify({ completed: true }) }), context)).status).toBe(401)
  expect((await DELETE(new Request("http://local", { method: "DELETE" }), context)).status).toBe(401)
  expect(mocks.complete).not.toHaveBeenCalled()
  expect(mocks.remove).not.toHaveBeenCalled()
  mocks.currentAccount.mockResolvedValue(account("account-b"))
  mocks.complete.mockResolvedValue(null)
  mocks.remove.mockResolvedValue(null)
  expect((await PATCH(new Request("http://local", { method: "PATCH", body: JSON.stringify({ completed: true }) }), context)).status).toBe(404)
  expect((await DELETE(new Request("http://local", { method: "DELETE" }), context)).status).toBe(404)
  expect(mocks.complete).toHaveBeenCalledWith("account-b", "507f1f77bcf86cd799439011", true)
  expect(mocks.remove).toHaveBeenCalledWith("account-b", "507f1f77bcf86cd799439011")
})

it("rejects non-object PATCH payloads", async () => {
  expect((await PATCH(new Request("http://local", { method: "PATCH", body: "null" }), context)).status).toBe(400)
  expect(mocks.complete).not.toHaveBeenCalled()
  expect(mocks.update).not.toHaveBeenCalled()
})
