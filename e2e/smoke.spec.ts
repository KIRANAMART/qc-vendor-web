import { expect, test } from '@playwright/test';
import { OWNER, signIn } from './helpers';

// Smoke tests on the production build (KAN-62). The server runs with SITE_URL=E2E_SITE_URL, like dev.
// Since KAN-169 the portal needs a signed-in vendor user: each test signs in as the owner first.

test('overview renders the vendor shell with design system styles', async ({ page }) => {
  await signIn(page, OWNER);
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  await expect(page).toHaveTitle('Overview | KiranaMart Vendor');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');

  // Active link colour comes from @kiranamart/tokens (primary Teal #0F7B5F), not local CSS.
  await expect(nav.getByRole('link', { name: 'Overview' })).toHaveCSS(
    'background-color',
    'rgb(15, 123, 95)'
  );
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain('Plus Jakarta Sans');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-IN');
});

test('sidebar navigates to the Orders placeholder and Inventory', async ({ page }) => {
  await signIn(page, OWNER);
  const nav = page.getByRole('navigation', { name: 'Main' });

  await nav.getByRole('link', { name: 'Orders' }).click();
  await expect(page).toHaveURL(/\/orders$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Orders');
  await expect(page.getByText('Orders coming soon')).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page');

  await nav.getByRole('link', { name: 'Inventory' }).click();
  await expect(page).toHaveURL(/\/inventory$/);
  await expect(page).toHaveTitle('Stock | KiranaMart Vendor');
  await expect(page.getByRole('heading', { level: 1, name: 'Stock' })).toBeVisible();
});

test('overview cards link to the modules', async ({ page }) => {
  await signIn(page, OWNER);
  await page
    .getByRole('main')
    .getByRole('link', { name: /Inventory/ })
    .click();
  await expect(page).toHaveURL(/\/inventory$/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('menu button opens the navigation sheet and closes after navigating', async ({ page }) => {
    await signIn(page, OWNER);
    await expect(page.getByRole('complementary')).toBeHidden(); // desktop sidebar hidden
    await page.getByRole('button', { name: 'Open menu' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await sheet.getByRole('link', { name: 'Orders' }).click();
    await expect(page).toHaveURL(/\/orders$/);
    await expect(sheet).toBeHidden();
  });
});

test('portal is never indexed', async ({ page, request }) => {
  await page.goto('/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  const res = await request.get('/robots.txt');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('User-Agent: *');
  expect(body).toContain('Disallow: /');
});

test('health probe and security headers', async ({ request }) => {
  const res = await request.get('/api/health', { headers: { 'x-request-id': 'req_e2e_smoke_1' } });
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: 'ok' });
  expect(res.headers()['x-request-id']).toBe('req_e2e_smoke_1');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
  expect(res.headers()['x-frame-options']).toBe('DENY');
});

test('unknown page returns 404 with a way back', async ({ page }) => {
  await signIn(page, OWNER);
  const res = await page.goto('/does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Go to overview' })).toHaveAttribute('href', '/');
});
