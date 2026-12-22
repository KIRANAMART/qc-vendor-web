import { expect, test } from '@playwright/test';
import { DARK_STORE, MANAGER, OWNER, PACKER, signIn } from './helpers';

// KAN-321 (VND-F4.1): the business profile, against the mock /vendor/v1 backend.

test('owner opens the profile from the menu and sees the bank account masked', async ({ page }) => {
  await signIn(page, OWNER);
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Business profile' })
    .click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByText('Vendor number VN-000012')).toBeVisible();
  await expect(page.getByText('•••••• 4321')).toBeVisible();
});

test('owner changes the shop details, a taken name is refused', async ({ page }) => {
  await signIn(page, DARK_STORE, undefined, '/login?next=%2Fprofile');
  // The licence of this vendor ends soon.
  await expect(page.getByText(/^Your FSSAI licence ends in/)).toBeVisible();
  await page.getByRole('link', { name: 'Edit' }).click();

  const name = page.getByLabel('Shop name');
  await name.fill('Daily Needs Corner');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(/already uses this name/)).toBeVisible();

  const free = `Green Basket ${String(Date.now()).slice(-6)}`;
  await name.fill(free);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole('main').getByText(free).first()).toBeVisible();
});

test('manager reads the profile without owner and bank account', async ({ page }) => {
  await signIn(page, MANAGER, undefined, '/login?next=%2Fprofile');
  await expect(page.getByRole('heading', { name: 'Business details' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bank account' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0);
  expect((await page.goto('/profile/edit'))?.status()).toBe(403);
});

test('packer has no profile and no locations', async ({ page }) => {
  await signIn(page, PACKER);
  for (const path of ['/profile', '/locations', '/locations/new']) {
    expect((await page.goto(path))?.status()).toBe(403);
  }
});
