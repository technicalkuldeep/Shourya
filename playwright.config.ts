import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  expect: { timeout: 15000 },
  use: {
    baseURL: process.env.SHOURYA_TEST_URL ?? "http://localhost:3000",
    launchOptions: { channel: "msedge" },
  },
})

