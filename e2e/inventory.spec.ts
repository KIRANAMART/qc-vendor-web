import { expect, test, type Page } from '@playwright/test';
import { DARK_STORE, MANAGER, OWNER, PACKER, signIn } from './helpers';

// KAN-506 (INV-F3): the vendor's stock against the mock /vendor/v1 backend. Tests run side by side on
// one server, so each one changes products no other test touches.
const stock = (page: Page) => page.getByRole('table', { name: 'Stock' });
const box = (page: Page, name: string) =>
  stock(page).getByRole('textbox', { name: `On the shelf: ${name}` });
const next = (path: string) => `/login?next=${encodeURIComponent(path)}`;

test('sold out switch works at once and keeps the number', async ({ page }) => {
  await signIn(page, OWNER, undefined, next('/inventory?q=potato'));
  const toggle = stock(page).getByRole('switch', { name: 'In stock: Potato, 1 kg' });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(page.getByText('Potato, 1 kg is sold out')).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await expect(box(page, 'Potato, 1 kg')).toHaveValue('9');
  await toggle.click();
  await expect(page.getByText('Potato, 1 kg is on sale again')).toBeVisible();
  await expect(toggle).toBeChecked();
});

test('numbers are saved from the list, and show up in the history', async ({ page }) => {
  await signIn(page, MANAGER, undefined, next('/inventory?q=cashew'));
  await box(page, 'Cashew Biscuits, 75 g').fill('12.5');
  await expect(page.getByText('Whole pieces only').first()).toBeVisible();
  await box(page, 'Cashew Biscuits, 75 g').fill('24');
  await box(page, 'Cashew Biscuits, 200 g').fill('40');
  await page.getByRole('button', { name: 'Save 2 numbers' }).click();
  await expect(page.getByText('2 numbers saved')).toBeVisible();
  await page.reload();
  await expect(box(page, 'Cashew Biscuits, 75 g')).toHaveValue('24');

  await page.getByRole('button', { name: 'Actions for Cashew Biscuits, 75 g' }).click();
  await page.getByRole('menuitem', { name: 'Stock history' }).click();
  const newest = page.getByRole('list', { name: 'Stock changes' }).getByRole('listitem').first();
  await expect(newest).toContainText('−7');
  await expect(newest).toContainText('Sunita Sharma');
});

test('a low product gets new goods and leaves the low stock list', async ({ page }) => {
  await signIn(page, OWNER, undefined, next('/inventory'));
  await page.getByRole('link', { name: /^Low stock/ }).click();
  await page.getByRole('button', { name: 'Add goods: Tomato, 500 g' }).click();
  const panel = page.getByRole('dialog', { name: 'Add new goods' });
  await panel.getByLabel('How many came in').fill('40');
  await panel.getByRole('button', { name: 'Add goods' }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add goods: Tomato, 500 g' })).toHaveCount(0);
});

test('downloads the list, changes it, and saves the file', async ({ page }) => {
  await signIn(page, OWNER, undefined, next('/inventory/files?location=loc_jpnagar'));
  await page.getByRole('link', { name: 'Download list' }).click();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^stock-jp-nagar-\d{4}-\d\d-\d\d\.csv$/);
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
  const csv = Buffer.concat(chunks).toString();
  expect(csv).toContain('PR-000116-1,7,7,');

  await page.getByRole('link', { name: 'Upload a file' }).click();
  await page.getByLabel('Choose a CSV file').setInputFiles({
    name: 'stock.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      csv.replace('PR-000116-1,7,7,', 'PR-000116-1,19,7,').replace('PR-000102-1,', 'PR-999999-1,')
    )
  });
  await page.getByRole('button', { name: 'Check file' }).click();
  await expect(page.getByText("You don't sell this at JP Nagar").first()).toBeVisible({
    timeout: 15_000
  });
  await page.getByRole('button', { name: 'Save 1 change' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Save 1 change' }).click();
  await expect(page.getByText('1 change is saved, 1 row was left out.')).toBeVisible({
    timeout: 15_000
  });
  await page.getByRole('link', { name: 'Go to stock' }).click();
  await expect(box(page, 'Onion, 1 kg')).toHaveValue('19');
});

test('goods in our dark stores can only be looked at; a packer has no stock', async ({ page }) => {
  await signIn(page, DARK_STORE, undefined, next('/inventory'));
  await expect(page.getByText(/Our team counts them/)).toBeVisible();
  await expect(stock(page).getByRole('textbox')).toHaveCount(0);
  await page.goto('/inventory/files');
  await expect(page.getByText('Our team counts your stock')).toBeVisible();
  await page.context().clearCookies();
  await signIn(page, PACKER);
  await expect(page.getByRole('link', { name: 'Inventory' })).toHaveCount(0);
  for (const path of ['/inventory', '/inventory/low-stock', '/inventory/files/new']) {
    expect((await page.goto(path))?.status()).toBe(403);
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('every stock page fits', async ({ page }) => {
    await signIn(page, OWNER, undefined, next('/inventory'));
    for (const path of [
      '/inventory',
      '/inventory/low-stock?location=all',
      '/inventory/files',
      '/inventory/files/new',
      '/inventory/files/SF-000009'
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0);
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(wider, path).toBeLessThanOrEqual(0);
    }
  });
});
