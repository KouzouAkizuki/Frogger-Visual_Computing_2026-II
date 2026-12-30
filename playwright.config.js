// Configuración de Playwright para las pruebas E2E.

import { defineConfig } from '@playwright/test'

const PYTHON = process.platform === 'win32' ? 'python' : 'python3'

const PUERTO = process.env.E2E_PORT ? Number(process.env.E2E_PORT) : 8021

export default defineConfig({
  testDir: 'test/e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `${PYTHON} -m http.server ${PUERTO}`,
    url: `http://localhost:${PUERTO}/frogger/`,
    reuseExistingServer: !process.env.CI,
  },
})
