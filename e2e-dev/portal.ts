// Vendor portal screens that more than one dev test goes through.
import { expect, type Page } from '@playwright/test';

/** Path of a link from an SMS: the test runs against E2E_BASE_URL, wherever the link points. */
const pathOf = (link: string) => new URL(link).pathname + new URL(link).search;

export async function savePassword(page: Page, link: string, password: string) {
  await page.goto(pathOf(link));
  await page.getByLabel('New password').fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Save password' }).click();
}

export async function signIn(page: Page, identifier: string, password: string, path = '/login') {
  await page.goto(path);
  await page.getByLabel('Mobile or email').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** The 15 min token has ended, the session has not. */
export const endAccessToken = (page: Page) => page.context().clearCookies({ name: 'qc_vnd_at' });

/** A test is faster than a person: waits when few of the 120 calls a minute are left. */
export async function waitForCalls(page: Page, needed = 60) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const answer = await fetch('/api/backend/vendor/v1/auth/me');
          return Number(answer.headers.get('x-ratelimit-remaining'));
        }),
      { timeout: 70_000, intervals: [5000], message: 'calls left in this minute' }
    )
    .toBeGreaterThanOrEqual(needed);
}
