import { defineConfig, devices } from '@playwright/test';

/**
 * Runs against the local dev servers by default. Set E2E_BASE_URL to run the same
 * suite against a deployed shell, e.g. the Zephyr production URL.
 */
const deployedUrl = process.env['E2E_BASE_URL'];
const baseURL = deployedUrl ?? 'http://localhost:8100';

export default defineConfig({
  testDir: './src',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI']
    ? [['github'], ['html', { open: 'never' }]]
    : 'list',
  // Remotes come from the CDN on deployed runs, so allow more time for the first load.
  expect: { timeout: deployedUrl ? 15_000 : 5_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: deployedUrl
    ? undefined
    : {
        command: 'pnpm nx serve shell',
        cwd: '../..',
        url: baseURL,
        reuseExistingServer: !process.env['CI'],
        timeout: 120_000,
      },
});
