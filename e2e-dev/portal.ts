// Vendor portal screens that more than one dev test goes through.
import type { Page } from '@playwright/test';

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
