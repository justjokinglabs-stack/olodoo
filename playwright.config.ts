import { defineConfig } from '@playwright/test'

// End-to-end checks of the player flows (P2.26). They drive a server that is already running
// (`pnpm dev`, pointed at a Neon dev branch or Docker Postgres) and never start one.
export default defineConfig({
  testDir: './e2e',
  // One flow at a time: every phone polls the same dev server, which compiles each route on first use.
  workers: 1,
  // Generous waits: a dev server compiles routes on first use, phones poll about once a second,
  // and a dev server short of memory can stall for a minute.
  timeout: 600_000,
  expect: { timeout: 90_000 },
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    // The installed Chrome, so no `playwright install` download is needed.
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
    actionTimeout: 30_000,
    navigationTimeout: 90_000,
    trace: 'retain-on-failure',
  },
})
