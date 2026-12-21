import { expect, test, type Page } from '@playwright/test';
import {
  createTestOwner,
  newTestMobile,
  newTestName,
  waitForMailWithLink,
  waitForSmsLink,
  type TestOwner
} from './dev-env';

// KAN-175 (IAM-I6): vendor login and vendor staff against the REAL dev stack: browser ->
// https://vendor.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend /vendor/v1. Two new test stores
// per run (A and B). Links come from the API log (SMS_DRIVER=log) and the worker log (MAIL_MAILER=log).
// See e2e-dev/README.md.

test.describe.configure({ mode: 'serial' });

const OWNER_PASSWORD = `Owner-${Date.now()}x`;
const PACKER_PASSWORD = `Packer-${Date.now()}x`;
const packer = { name: newTestName('Packer'), mobile: newTestMobile() };
let ownerA: TestOwner;
let ownerB: TestOwner;
let packerEditPath = '';

const pathOf = (link: string) => new URL(link).pathname + new URL(link).search;

async function savePassword(page: Page, link: string, password: string) {
  await page.goto(pathOf(link));
  await page.getByLabel('New password').fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Save password' }).click();
}

async function signIn(page: Page, identifier: string, password: string, path = '/login') {
  await page.goto(path);
  await page.getByLabel('Mobile or email').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

const staffTable = (page: Page) => page.getByRole('table', { name: 'Staff' });
const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

test.beforeAll(async () => {
  ownerA = await createTestOwner('store-a', newTestName('Asha'));
  ownerB = await createTestOwner('store-b', newTestName('Bala'));
});

test('owner sets the password from the invite link and logs in; tokens stay in httpOnly cookies', async ({
  page,
  context
}) => {
  await savePassword(page, ownerA.inviteLink, OWNER_PASSWORD);
  await expect(page.getByText('Password set. Sign in with your new password.')).toBeVisible();

  await signIn(page, ownerA.mobile, 'Wrong-pass-1');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Mobile/email or password is wrong'
  );
  await signIn(page, ownerA.mobile, OWNER_PASSWORD);
  await expect(page).toHaveURL(/\/$/);
  await expect(mainNav(page).getByRole('link', { name: 'Staff' })).toBeVisible();

  const cookies = await context.cookies();
  const access = cookies.find((c) => c.name === 'qc_vnd_at');
  const refresh = cookies.find((c) => c.name === 'qc_vnd_rt');
  expect(access?.httpOnly && refresh?.httpOnly).toBe(true);
  expect(access?.value).toMatch(/^qcva_/);
  expect(refresh?.path).toBe('/api/auth');

  // Access token gone (as after 15 min): the session is renewed silently with the refresh token.
  await context.clearCookies({ name: 'qc_vnd_at' });
  await page.goto('/staff');
  await expect(page).toHaveURL(/\/staff$/);
  await expect(page.getByText('Only you so far')).toBeVisible();
});

test('owner adds a packer; the packer logs in and cannot see or open staff pages', async ({
  page,
  browser
}) => {
  await signIn(page, ownerA.mobile, OWNER_PASSWORD, '/login?next=%2Fstaff%2Fnew');
  await expect(page).toHaveURL(/\/staff\/new$/);
  await page.getByLabel('Full name').fill(packer.name);
  await page.getByLabel('Mobile').fill(packer.mobile);
  await page.getByRole('radio', { name: /^Packer/ }).check();
  await page.getByRole('button', { name: 'Add and send invite' }).click();
  await expect(page).toHaveURL(/\/staff$/);
  const row = staffTable(page).getByRole('row', { name: new RegExp(packer.name) });
  await expect(row).toContainText('Invited');
  await row.getByRole('button', { name: `Actions for ${packer.name}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await expect(page).toHaveURL(/\/staff\/[^/]+\/edit$/);
  packerEditPath = new URL(page.url()).pathname;

  // The packer, in their own browser.
  const packerContext = await browser.newContext();
  const packerPage = await packerContext.newPage();
  const invite = await waitForSmsLink(packer.mobile, 'set-password');
  await savePassword(packerPage, invite, PACKER_PASSWORD);
  await expect(packerPage.getByText('Password set. Sign in with your new password.')).toBeVisible();
  await signIn(packerPage, packer.mobile, PACKER_PASSWORD);
  await expect(packerPage).toHaveURL(/\/orders$/);
  await expect(mainNav(packerPage).getByRole('link', { name: 'Orders' })).toBeVisible();
  await expect(mainNav(packerPage).getByRole('link', { name: 'Staff' })).toHaveCount(0);

  for (const path of ['/staff', '/staff/new', packerEditPath]) {
    expect((await packerPage.goto(path))?.status(), path).toBe(403);
    await expect(
      packerPage.getByRole('heading', { name: "You don't have access to this page" })
    ).toBeVisible();
  }
  // Not only the page: the backend refuses the packer's API calls as well.
  const api = await packerPage.request.get('/api/backend/vendor/v1/access/staff');
  expect(api.status()).toBe(403);
  await packerContext.close();

  await page.goto('/staff');
  await expect(row).toContainText('Active');
});

test("store B cannot see or change store A's staff", async ({ page }) => {
  await savePassword(page, ownerB.inviteLink, OWNER_PASSWORD);
  await expect(page.getByText('Password set. Sign in with your new password.')).toBeVisible();
  await signIn(page, ownerB.mobile, OWNER_PASSWORD, '/login?next=%2Fstaff');
  await expect(page).toHaveURL(/\/staff$/);
  await expect(page.getByText('Only you so far')).toBeVisible();

  await page.goto(`/staff?q=${packer.mobile}`);
  await expect(page.getByText('No staff match these filters')).toBeVisible();
  await page.goto(packerEditPath);
  await expect(page.getByText('Staff member not found.')).toBeVisible();

  const id = packerEditPath.split('/')[2]!;
  const origin = new URL(page.url()).origin;
  const show = await page.request.get(`/api/backend/vendor/v1/access/staff/${id}`);
  expect(show.status()).toBe(404);
  const off = await page.request.post(`/api/backend/vendor/v1/access/staff/${id}/deactivate`, {
    data: { reason: 'Not my store' },
    headers: { Origin: origin }
  });
  expect(off.status()).toBe(404);
});

test('forgot password: link by SMS and email, works once, old password stops working', async ({
  page
}) => {
  await page.goto('/forgot-password');
  await page.getByLabel('Mobile or email').fill(ownerB.email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your phone' })).toBeVisible();

  const link = await waitForSmsLink(ownerB.mobile, 'reset-password');
  await waitForMailWithLink(link);
  await savePassword(page, link, `${OWNER_PASSWORD}2`);
  await expect(page.getByText('Password changed. Sign in with your new password.')).toBeVisible();
  await savePassword(page, link, `${OWNER_PASSWORD}3`);
  await expect(page.getByRole('heading', { name: 'This link has expired' })).toBeVisible();

  await signIn(page, ownerB.email, OWNER_PASSWORD);
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Mobile/email or password is wrong'
  );
  await signIn(page, ownerB.email, `${OWNER_PASSWORD}2`);
  await expect(page).toHaveURL(/\/$/);
});

test('owner deactivates the packer: signed out at once and refused at login', async ({
  page,
  browser
}) => {
  const packerContext = await browser.newContext();
  const packerPage = await packerContext.newPage();
  await signIn(packerPage, packer.mobile, PACKER_PASSWORD);
  await expect(packerPage).toHaveURL(/\/orders$/);

  await signIn(page, ownerA.mobile, OWNER_PASSWORD, '/login?next=%2Fstaff');
  await page.getByRole('button', { name: `Actions for ${packer.name}` }).click();
  await page.getByRole('menuitem', { name: 'Deactivate' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Reason').fill('End of the e2e test');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(dialog).toBeHidden();
  await expect(staffTable(page).getByRole('row', { name: new RegExp(packer.name) })).toContainText(
    'Inactive'
  );

  await packerPage.goto('/orders');
  await expect(packerPage).toHaveURL(/\/login\?/);
  await signIn(packerPage, packer.mobile, PACKER_PASSWORD);
  await expect(packerPage.getByRole('main').getByRole('alert')).toHaveText(
    "Can't sign in with this account. Ask your store owner."
  );
  await packerContext.close();

  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login\?reason=signed-out$/);
  await page.goto('/staff');
  await expect(page).toHaveURL(/\/login\?next=%2Fstaff$/);
});
