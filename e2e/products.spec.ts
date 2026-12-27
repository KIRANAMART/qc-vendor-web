import { expect, test, type Page } from '@playwright/test';
import { DARK_STORE, MANAGER, OWNER, PACKER, signIn } from './helpers';

// KAN-377 (CAT-F4.1): my products and the catalog, against the mock /vendor/v1 backend. Tests run
// side by side on one server, so each one changes products no other test touches.

const table = (page: Page, name: string) => page.getByRole('table', { name });
const row = (page: Page, product: string) =>
  table(page, 'Products').getByRole('row').filter({ hasText: product });

test('owner adds a product from the catalog, finds it, and removes it', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fproducts');
  await page.getByRole('link', { name: 'Add products' }).click();
  await page.getByRole('searchbox').fill('black pepper');
  await page.getByRole('button', { name: 'Add Black Pepper' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: 'See all details' }).click();
  await expect(panel.getByRole('button', { name: 'Back to sizes' })).toBeVisible();
  await page.goBack();
  await panel.getByRole('button', { name: 'Add 1 size' }).click();
  await expect(page.getByText('1 size added at 2 locations')).toBeVisible();

  await page.goto('/products?status=to_finish&q=pepper');
  await expect(row(page, 'Black Pepper')).toContainText('Needs price and stock');
  await row(page, 'Black Pepper')
    .getByRole('button', { name: /^Actions/ })
    .click();
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await page.getByRole('checkbox', { name: 'Also remove it from JP Nagar' }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText('No products match')).toBeVisible();
});

test('pause and put on sale again, also several at once', async ({ page }) => {
  await signIn(page, MANAGER, undefined, '/login?next=%2Fproducts%3Fq%3Dcashew');
  const sell = page.getByRole('switch', { name: 'Sell Cashew Biscuits, 75 g' });
  await sell.click();
  await expect(sell).not.toBeChecked();
  await page.reload();
  await expect(row(page, '75 g')).toContainText('By you');

  await table(page, 'Products').getByRole('checkbox').first().click();
  const bar = page.getByRole('toolbar', { name: 'Selected products' });
  await expect(bar.getByText('3 selected')).toBeVisible();
  await bar.getByRole('button', { name: 'Put on sale' }).click();
  await expect(page.getByText('3 put on sale')).toBeVisible();
  await expect(sell).toBeChecked();
});

test('a product with open orders stays', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fproducts%3Fq%3Dtoned');
  await page.getByRole('button', { name: 'Actions for Toned Milk, 500 ml' }).click();
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByRole('dialog', { name: "You can't remove it yet" })).toContainText(
    '2 open orders'
  );
});

test('stock in our dark stores: products without a location', async ({ page }) => {
  await signIn(page, DARK_STORE, undefined, '/login?next=%2Fproducts');
  await expect(page.getByText(/Your stock is in our dark stores/)).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Location' })).toHaveCount(0);
});

test('packer has no products', async ({ page }) => {
  await signIn(page, PACKER);
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Products' })
  ).toHaveCount(0);
  for (const path of ['/products', '/products/catalog', '/products/requests/new']) {
    expect((await page.goto(path))?.status()).toBe(403);
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('cards fit, and several can be selected from the menu', async ({ page }) => {
    await signIn(page, OWNER, undefined, '/login?next=%2Fproducts%3Fq%3Dcurd');
    const list = page.getByRole('list', { name: 'Products' });
    await list.getByRole('button', { name: 'Actions for Curd, 400 g' }).click();
    await page.getByRole('menuitem', { name: 'Select' }).click();
    await expect(page.getByText('1 selected')).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(360);
  });
});
