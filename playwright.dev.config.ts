import { defineConfig, devices } from '@playwright/test';
import { DEV_BASE_URL } from './e2e-dev/dev-env';

// KAN-175 (IAM-I6): end-to-end vendor login and staff against the REAL dev stack
// (vendor web AUTH_MODE=laravel -> Kong -> qc-backend). Not part of CI: it creates test stores and reads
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
