import { expect, type Locator, type Page } from '@playwright/test';

// Mock logins (src/lib/auth/adapters/mock-store.ts). The e2e server runs with AUTH_MODE unset = mock.
export const PASSWORD = 'Vendor-Pass-123';
export const OWNER = '9845012101'; // Ramesh Sharma, Sharma Kirana
export const MANAGER = '9845012102'; // Sunita Sharma
export const OWNER_ONLY_STORE = '9000000003'; // Anil Kumar, Fresh Mart (no staff yet)
export const PACKER = '9000000005'; // Nisha Roy, Green Basket (orders only)
export const DARK_STORE = '9000000004'; // Farah Ali, Green Basket (stock in our dark stores)

export async function signIn(page: Page, identifier: string, password = PASSWORD, path = '/login') {
  await page.goto(path);
  await page.getByLabel('Mobile or email').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Our form banner (role=alert). Next's route announcer is also role=alert, outside <main>. */
export const banner = (page: Page): Locator => page.getByRole('main').getByRole('alert');
