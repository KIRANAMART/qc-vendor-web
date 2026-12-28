import { expect, test, type Page } from '@playwright/test';
import { DARK_STORE, MANAGER, OWNER, PACKER, signIn } from './helpers';

// KAN-445 (PRC-F1): the vendor's own prices against the mock /vendor/v1 backend. Tests run side by
// side on one server, so each one changes products no other test touches.
const box = (page: Page, name: string) =>
  page
    .getByRole('table', { name: 'Prices' })
    .getByRole('textbox', { name: `Your price for ${name}` });
const saveBar = (page: Page) => page.getByRole('region', { name: 'Unsaved changes' });

test('owner sets prices: above the MRP is refused, two are saved at once', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fprices%3Fq%3Dmaida');
  await box(page, 'Maida, 500 g').fill('35');
  await expect(page.getByText('More than the MRP of ₹34.00.').first()).toBeVisible();
  await expect(saveBar(page).getByRole('button', { name: 'Save' })).toBeDisabled();
  await box(page, 'Maida, 500 g').fill('32.50');
  await box(page, 'Maida, 1 kg').fill('60');
  await saveBar(page).getByRole('button', { name: 'Save 2 prices' }).click();
  await expect(page.getByText('2 prices saved')).toBeVisible();
  await expect(saveBar(page)).toHaveCount(0);
  await page.reload();
  await expect(box(page, 'Maida, 500 g')).toHaveValue('32.50');

  await page.getByRole('button', { name: 'Actions for Maida, 500 g' }).click();
  await page.getByRole('menuitem', { name: 'Price history' }).click();
  await expect(page.getByRole('dialog').getByText('₹34.00 to ₹32.50')).toBeVisible();
});

test('a missing digit is asked, and leaving asks too', async ({ page }) => {
  await signIn(page, MANAGER, undefined, '/login?next=%2Fprices%3Fq%3Dginger');
  await box(page, 'Ginger Biscuits, 150 g').fill('15');
  await saveBar(page).getByRole('button', { name: 'Save 1 price' }).click();
  const dialog = page.getByRole('dialog', { name: 'Is ₹15.00 right?' });
  await dialog.getByRole('button', { name: 'Change it' }).click();
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Orders' })
    .click();
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(box(page, 'Ginger Biscuits, 150 g')).toHaveValue('15');
  // A tab of the same page loses nothing.
  await page.getByRole('link', { name: /^No price/ }).click();
  await expect(saveBar(page)).toContainText('1 price changed.');
});

test('asks for a new MRP with a photo', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fproducts%3Fq%3Dcumin');
  await page.getByRole('button', { name: 'Actions for Cumin Seeds, 100 g' }).click();
  await page.getByRole('menuitem', { name: 'Change price' }).click();
  await expect(page).toHaveURL(/\/prices\?listing=/);
  await box(page, 'Cumin Seeds, 100 g').fill('70');
  await page.getByRole('table').getByRole('button', { name: 'My pack shows a higher MRP' }).click();
  const panel = page.getByRole('dialog', { name: 'Ask for a new MRP' });
  await panel.getByLabel('MRP on the pack, ₹').fill('70');
  const photo = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 900 });
    canvas.getContext('2d')!.fillRect(0, 0, 900, 900);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await panel.locator('input[type=file]').setInputFiles({
    name: 'mrp.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo, 'base64')
  });
  await expect(panel.getByText('Uploaded')).toBeVisible();
  await panel.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText('Request sent. We answer by SMS')).toBeVisible();
  await expect(page.getByRole('table').getByText('New MRP asked')).toBeVisible();
});

test('stock in our dark stores: one price for the city; a packer has no prices', async ({
  page
}) => {
  await signIn(page, DARK_STORE, undefined, '/login?next=%2Fprices');
  await expect(page.getByText(/one price counts for the whole city/)).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Location' })).toHaveCount(0);
  await page.context().clearCookies();
  await signIn(page, PACKER);
  await expect(page.getByRole('link', { name: 'Prices' })).toHaveCount(0);
  expect((await page.goto('/prices'))?.status()).toBe(403);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('cards fit, and the save bar stays on the screen', async ({ page }) => {
    await signIn(page, OWNER, undefined, '/login?next=%2Fprices');
    const list = page.getByRole('list', { name: 'Prices' });
    const price = list.getByRole('textbox', { name: 'Your price for Besan, 1 kg' });
    await price.fill('112');
    await expect(saveBar(page)).toBeInViewport();
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await width()).toBeLessThanOrEqual(360);
    await price.fill('200');
    await list.getByRole('button', { name: 'My pack shows a higher MRP' }).click();
    await expect(page.getByRole('dialog', { name: 'Ask for a new MRP' })).toBeVisible();
    expect(await width()).toBeLessThanOrEqual(360);
  });
});
