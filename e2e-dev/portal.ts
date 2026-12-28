// Vendor portal screens that more than one dev test goes through.
import { expect, type Page } from '@playwright/test';
import { CITY } from './approved-vendor';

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

/** Same-origin call as the signed-in vendor, through the vendor web's own proxy. */
export const call = (page: Page, method: string, path: string, body?: unknown) =>
  page.evaluate(
    async ({ method, path, body }) => {
      const answer = await fetch(`/api/backend/vendor/v1${path}`, {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      return { status: answer.status, body: await answer.json() };
    },
    { method, path, body }
  );

/** Only name, address and pin: no hours, so no customer can order there. `east` in degrees from the pin of the city. */
export async function addLocation(page: Page, mobile: string, name: string, east = 0) {
  const { status, body } = await call(page, 'POST', '/partners/locations', {
    name,
    building_street: 'Test jetty 2',
    area: 'Kavaratti',
    pincode: '682555',
    latitude: CITY.latitude,
    longitude: CITY.longitude + east,
    landmark: null,
    contact_name: 'Test Contact',
    contact_phone: `+91${mobile}`,
    radius_km: null,
    delivery_minutes: null,
    hours: null,
    closures: []
  });
  expect(status, `${name}: ${JSON.stringify(body)}`).toBe(201);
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
