import { defineConfig, devices } from '@playwright/test';
import { DEV_BASE_URL } from './e2e-dev/dev-env';

// End-to-end tests against the REAL dev stack: vendor login and staff (KAN-175), registration (KAN-324),
// profile and locations (KAN-325), products and product requests with the admin web (KAN-383)
// (vendor web AUTH_MODE=laravel -> Kong -> qc-backend). Not part of CI: they create test data and read
// SMS and email links with kubectl. Run: pnpm test:e2e:dev   Settings: e2e-dev/README.md
export default defineConfig({
  testDir: './e2e-dev',
  testMatch: '**/*.spec.ts', // *.test.ts there are Vitest unit tests of the helpers
  // One flow after another: they share two test stores and the backend's login limits.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-dev' }]],
  use: {
    baseURL: DEV_BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
