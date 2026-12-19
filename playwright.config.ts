import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e', fullyParallel: true, workers: 4, timeout: 30_000, reporter: 'line',
  use: { baseURL: 'http://localhost:4199', channel: 'msedge', locale: 'it-IT' },
  webServer: { command: 'npx vite build && npx vite preview --port 4199 --strictPort', url: 'http://localhost:4199', reuseExistingServer: false },
})
