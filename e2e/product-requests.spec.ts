import { expect, test, type Page } from '@playwright/test';
import { MANAGER, OWNER, signIn } from './helpers';

// KAN-377 (CAT-F4.2): requests for products we don't have, against the mock /vendor/v1 backend.
// The photo really goes through our route /api/catalog/photos.

/** A real JPG, drawn in the browser. */
async function photo(page: Page, pixels: number) {
  const data = await page.evaluate((size) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.getContext('2d')!.fillRect(0, 0, size, size);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }, pixels);
  return { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(data, 'base64') };
}
async function pick(page: Page, title: string, pixels = 900) {
  await page.locator(`input[data-photo="${title}"]`).setInputFiles(await photo(page, pixels));
}
async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('manager asks for a new product, takes it back and sends it again', async ({ page }) => {
  const name = `Barley Flour ${String(Date.now()).slice(-6)}`;
  await signIn(page, MANAGER, undefined, '/login?next=%2Fproducts%2Frequests%2Fnew');

  await page.getByLabel('Barcode or product name').fill(name);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('link', { name: /continue/i }).click();
  await expect(page.getByLabel('Product name')).toHaveValue(name);

  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText('Add this photo')).toHaveCount(2);

  await pick(page, 'Front of the pack');
  await pick(page, 'Back with the label', 480);
  await expect(page.getByText('Too small, 480 px. Needs 800 px')).toBeVisible();
  await pick(page, 'Back with the label');
  await expect(page.getByText('Uploaded', { exact: true })).toHaveCount(2);

  await page.getByRole('combobox', { name: 'Brand' }).fill('hill');
  await page.getByRole('option', { name: 'Hill Farm' }).click();
  await page.getByRole('combobox', { name: 'Category' }).fill('flour');
  await page.getByRole('option', { name: /Flours/ }).click();
  await page.getByLabel('Size', { exact: true }).fill('500');
  await choose(page, 'Unit', 'g');
  await page.getByLabel('MRP', { exact: true }).fill('62.50');
  await choose(page, 'Food type', 'Veg');
  await choose(page, 'Storage', 'Room temperature');
  await page.getByLabel('Shelf life in days').fill('120');

  // Kept in the browser until it is sent.
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Leave and keep' }).click();
  await expect(page).toHaveURL(/\/products\/requests$/);
  await page.getByRole('link', { name: 'Request a new product' }).click();
  await expect(page.getByText(/^You started this on/)).toBeVisible();
  await page.getByRole('button', { name: 'Send request' }).click();

  await expect(page.getByText('Thank you, we have your request.')).toBeVisible();
  await expect(page).toHaveURL(/\/products\/requests\/NP-\d+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect(page.getByText('MRP ₹62.50')).toBeVisible();

  await page.getByRole('button', { name: 'Take back' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Take back' }).click();
  await expect(page.getByText('Request taken back')).toBeVisible();
  await page.getByRole('link', { name: `Send ${name} again` }).click();
  await expect(page.getByText('Sent last time')).toHaveCount(2);
  await page.getByLabel('Shelf life in days').fill('90');
  await page.getByRole('button', { name: 'Send again' }).click();
  await expect(page.getByText('Thank you, we have your request.')).toBeVisible();
  await expect(page.getByText('90 days')).toBeVisible();
});

test('an unfinished request is gone after signing out', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fproducts%2Frequests%2Fnew%3Fname%3DMillet');
  await page.getByLabel('Product name').fill('Millet mix');
  await expect
    .poll(() => page.evaluate(() => Object.keys(localStorage).join()))
    .toContain('product-request');
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate(() => Object.keys(localStorage).join())).not.toContain(
    'product-request'
  );
});

test('answers: rejected, approved into a product we had, unknown', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fproducts%2Frequests%3Fstatus%3Drejected');
  await page.getByRole('link', { name: 'Jeera rice mix', exact: true }).click();
  await expect(page.getByText(/Photos not usable/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Fix and send again' })).toBeVisible();
  await page.goto('/products/requests/NP-000199');
  await expect(page.getByText(/We already had this product as/)).toBeVisible();
  await page.goto('/products/requests/NP-999999');
  await expect(page.getByRole('heading', { name: 'Request not found' })).toBeVisible();
});
