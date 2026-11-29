import { beforeEach, expect, it, vi } from "vitest"
const mocks = vi.hoisted(() => ({ write: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/env", () => ({ env: () => ({ AUTH_SECRET: "isolated-test-secret" }) }))
vi.mock("@/lib/database/connect", () => ({ connectDatabase: vi.fn() }))
vi.mock("@/models/email-auth", () => ({ AuthCounter: { updateOne: mocks.write } }))

import { requestAddress, takeCooldown, takeLimit } from "../../src/services/auth-rate"

beforeEach(() => vi.resetAllMocks())

it("counts persistent request budget in an atomic bounded update", async () => {
  mocks.write.mockResolvedValueOnce({ upsertedCount: 1 }).mockResolvedValueOnce({ modifiedCount: 1 }).mockRejectedValueOnce({ code: 11000 })
  const useLimit = () => takeLimit("email-daily", "brevo", 250, 86_400_000, 12)
  await expect(useLimit()).resolves.toBe(true)
  await expect(useLimit()).resolves.toBe(true)
  await expect(useLimit()).resolves.toBe(false)
  const [filter, update] = mocks.write.mock.calls[0]
  expect(filter).toMatchObject({ _id: expect.stringMatching(/^[a-f0-9]{64}$/), count: { $lt: 250 } })
  expect(update).toMatchObject({ $inc: { count: 1 }, $setOnInsert: { expiresAt: expect.any(Date) } })
  expect(mocks.write.mock.calls[1][0]._id).toBe(filter._id)
})

it("holds the actual one-minute expiry across wall-clock window boundaries", async () => {
  mocks.write.mockResolvedValueOnce({ upsertedCount: 1 }).mockRejectedValueOnce({ code: 11000 })
  const now = new Date(59_999)
  await expect(takeCooldown("learner@example.test", 60_000, now)).resolves.toBe(true)
  await expect(takeCooldown("learner@example.test", 60_000, new Date(60_001))).resolves.toBe(false)
  expect(mocks.write.mock.calls[0][1].$set.expiresAt).toEqual(new Date(119_999))
  expect(mocks.write.mock.calls[0][0]._id).toBe(mocks.write.mock.calls[1][0]._id)
})

it("only accepts a single IP through the explicitly configured trusted header", () => {
  const previous = process.env.AUTH_CLIENT_IP_HEADER
  process.env.AUTH_CLIENT_IP_HEADER = "x-test-client-ip"
  try {
    expect(requestAddress(new Headers({ "x-forwarded-for": "192.0.2.1" }))).toBe("unknown")
    expect(requestAddress(new Headers({ "x-test-client-ip": "192.0.2.1" }))).toBe("192.0.2.1")
    expect(requestAddress(new Headers({ "x-test-client-ip": "192.0.2.1, 192.0.2.2" }))).toBe("unknown")
  } finally {
    if (previous === undefined) delete process.env.AUTH_CLIENT_IP_HEADER
    else process.env.AUTH_CLIENT_IP_HEADER = previous
  }
})
