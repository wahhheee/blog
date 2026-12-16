import { defineConfig } from '@playwright/test'
import { pathTo } from './src/lib/paths.ts'

const url = (port: number) => `http://127.0.0.1:${port}${pathTo()}`

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: 'list',
  use: {
    baseURL: url(4462),
    viewport: { width: 1440, height: 960 },
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: [4461, 4462].map((port) => ({
    command: `pnpm exec astro preview --ignore-lock --host 127.0.0.1 --port ${port} --outDir ${port === 4461 ? 'dist' : '.cache/demo'}`,
    url: url(port),
    reuseExistingServer: false,
  })),
})
