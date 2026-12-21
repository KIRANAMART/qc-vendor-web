import { expect, test } from '@playwright/test';
import { MANAGER, OWNER, PASSWORD, banner, signIn } from './helpers';

// KAN-169 (IAM-F6.1): vendor login, forgot / reset / set password, session check, sign out.
// Each test uses its own mock login, so parallel tests don't lock or change each other.

test('signed-out visitor goes to login and back to the page after sign in; tokens are httpOnly', async ({
  page,
  context
}) => {
  await page.goto('/staff?q=vi');
  await expect(page).toHaveURL(/\/login\?next=%2Fstaff%3Fq%3Dvi$/);
  await expect(page.getByRole('heading', { name: 'Sign in to your store' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Enter a 10-digit mobile number or a valid email')).toBeVisible();
  await expect(page.getByText('Enter your password')).toBeVisible();

  await page.getByLabel('Mobile or email').fill('+91 98450 12101');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/staff\?q=vi$/);

  const cookies = await context.cookies();
  const session = cookies.filter((c) => c.name.startsWith('qc_vnd_'));
  expect(session.map((c) => c.name).toSorted()).toEqual(['qc_vnd_at', 'qc_vnd_rt', 'qc_vnd_s']);
  for (const c of session) expect(c.httpOnly).toBe(true);
  expect(session.find((c) => c.name === 'qc_vnd_rt')?.path).toBe('/api/auth');
  expect(await page.evaluate(() => document.cookie)).not.toContain('qc_vnd');
});

test('wrong password shows one message; 5 wrong tries lock sign-in', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Mobile or email').fill('9900311874'); // Pooja (packer)
  for (let i = 0; i < 5; i++) {
    await page.getByLabel('Password', { exact: true }).fill('Wrong-pass-1');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(banner(page)).toBeVisible();
    if (i === 0) {
      await expect(banner(page)).toContainText('Mobile/email or password is wrong');
      await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
    }
    if (await page.getByRole('button', { name: 'Sign in' }).isDisabled()) break;
  }
  await expect(banner(page)).toContainText('Sign-in is locked for 15 min');
  await expect(page.getByRole('link', { name: 'Reset your password' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeDisabled();
});

test('deactivated staff and a paused store get their own message', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Mobile or email').fill('9886140032'); // Deepak, inactive
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(banner(page)).toHaveText("Can't sign in with this account. Ask your store owner.");

  await page.getByLabel('Mobile or email').fill('9000000002');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(banner(page)).toContainText('This store account is paused');
});

test('forgot password -> check your phone; reset link sets a new password', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByLabel('Mobile or email').fill('9731045520');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your phone' })).toBeVisible();
  await expect(page.getByText('If an account exists for 97XXXXX520')).toBeVisible();
  await expect(page.getByText(/Resend in 0:5\d/)).toBeVisible();

  await page.goto('/reset-password?token=expired');
  await page.getByLabel('New password').fill('Kirana-2026x');
  await page.getByLabel('Confirm password').fill('Kirana-2026x');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('heading', { name: 'This link has expired' })).toBeVisible();

  const fresh = `Vikas-${Date.now()}`;
  await page.goto('/reset-password?token=mock-reset:9731045520');
  await page.getByLabel('New password').fill('short');
  await expect(page.getByRole('list', { name: 'Password rules' })).toContainText('(not yet)');
  await page.getByLabel('New password').fill(fresh);
  await page.getByLabel('Confirm password').fill(`${fresh}x`);
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByText('Passwords do not match')).toBeVisible();
  await page.getByLabel('Confirm password').fill(fresh);
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page).toHaveURL(/\/login\?reset=1$/);
  await expect(page.getByText('Password changed. Sign in with your new password.')).toBeVisible();

  // Vikas is a packer: lands on Orders.
  await signIn(page, '9731045520', fresh, '/login');
  await expect(page).toHaveURL(/\/orders$/);
});

test('invited packer sets a password from the invite link and lands on Orders without Staff', async ({
  page
}) => {
  const fresh = `Salman-${Date.now()}`;
  await page.goto('/set-password?token=mock-invite:8095522019');
  await expect(page.getByRole('heading', { name: 'Set your password' })).toBeVisible();
  await page.getByLabel('New password').fill(fresh);
  await page.getByLabel('Confirm password').fill(fresh);
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByText('Password set. Sign in with your new password.')).toBeVisible();

  await signIn(page, '8095522019', fresh);
  await expect(page).toHaveURL(/\/orders$/);
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Orders' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Staff' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Inventory' })).toHaveCount(0);
  const res = await page.goto('/staff');
  expect(res?.status()).toBe(403);
});

test('the Staff menu is only for the owner; a manager gets 403 on /staff', async ({ page }) => {
  await signIn(page, MANAGER);
  await expect(page).toHaveURL(/\/$/);
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Inventory' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Staff' })).toHaveCount(0);
  const res = await page.goto('/staff');
  expect(res?.status()).toBe(403);
  await expect(
    page.getByRole('heading', { name: "You don't have access to this page" })
  ).toBeVisible();
});

test('sign out ends the session on this device', async ({ page }) => {
  await signIn(page, OWNER);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login\?reason=signed-out$/);
  await expect(page.getByText('You are signed out.')).toBeVisible();
  await page.goto('/staff');
  await expect(page).toHaveURL(/\/login\?next=%2Fstaff$/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 760 } });

  test('login is full width without the illustration panel', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('complementary')).toBeHidden();
    const button = page.getByRole('button', { name: 'Sign in' });
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThan(300);
  });
});
