import { expect, test, type Page } from '@playwright/test';
import { DARK_STORE, MANAGER, OWNER, OWNER_ONLY_STORE, signIn } from './helpers';

// KAN-321 (VND-F4.2): locations and the delivery area, against the mock /vendor/v1 backend with
// the drawn test map (MAP_PROVIDER=fake). Google's map: src/features/maps/google-maps.test.tsx.

const areaOf = (page: Page) => page.locator('[data-circle="area"]');
const radius = (page: Page) => page.getByLabel('Deliver up to (km)', { exact: true });

/** Tests run side by side on one server, so each run adds its own name. */
const freshName = (start: string) => `${start} ${String(Date.now()).slice(-6)}`;

test('owner adds a location in two steps, switches it on and off, and removes it', async ({
  page
}) => {
  const name = freshName('Indiranagar');
  await signIn(page, OWNER_ONLY_STORE, undefined, '/login?next=%2Flocations');

  // Step 1: address, pin and area. The area is drawn as soon as there is a pin.
  await page.goto('/locations/new');
  await page.getByLabel('Location name').fill(name);
  await expect(radius(page)).toBeDisabled();
  await page.getByRole('combobox', { name: 'Search your shop address' }).fill('112 outer ring');
  await page.getByRole('option').first().click();
  await expect(radius(page)).toHaveValue('3');
  await expect(areaOf(page)).toHaveAttribute('data-km', '3');
  await page.getByRole('button', { name: 'Add location' }).click();
  await expect(page).toHaveURL(/\/locations$/);
  const row = page
    .getByRole('table', { name: 'Locations' })
    .getByRole('row')
    .filter({ hasText: name });
  await expect(row).toContainText('Needs hours');

  // Step 2: opening hours.
  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByRole('switch', { name: 'Monday open' }).click();
  await page.getByRole('checkbox', { name: /24 hours/ }).click();
  await page.getByRole('button', { name: 'Copy Monday to all days' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(`${name} is ready.`)).toBeVisible();

  const orders = page
    .getByRole('table', { name: 'Locations' })
    .getByRole('switch', { name: `Taking orders at ${name}` });
  await orders.click();
  await expect(orders).toBeChecked();
  await orders.click();
  await page.getByRole('button', { name: 'Stop orders' }).click();
  await expect(orders).not.toBeChecked();

  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await page.getByRole('button', { name: 'Remove location' }).click();
  await expect(page.getByRole('table').getByText(name)).toHaveCount(0);
});

test('the delivery area follows the radius, a smaller one asks first', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Flocations%2Floc_jayanagar%2Fedit');
  await expect(areaOf(page)).toHaveAttribute('data-km', '3');
  const drawn = async () => (await areaOf(page).boundingBox())!.width;
  const before = await drawn();
  await radius(page).fill('2');
  await expect(areaOf(page)).toHaveAttribute('data-km', '2');
  await expect.poll(drawn).toBeLessThan(before);

  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Deliver to a smaller area?' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(radius(page)).toHaveValue('2');
});

test('the map of all areas names what is missing', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Flocations');
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(page.getByRole('img', { name: /Jayanagar 4th Block 3 km/ })).toBeVisible();
  await expect(page.getByText(/Banashankari is not on the map/)).toBeVisible();
});

test('a location with open orders stays', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Flocations');
  await page.getByRole('button', { name: 'Actions for JP Nagar' }).click();
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await expect(page.getByRole('heading', { name: "You can't remove JP Nagar yet" })).toBeVisible();
});

test('manager reads a location but can not edit it', async ({ page }) => {
  await signIn(page, MANAGER, undefined, '/login?next=%2Flocations');
  await expect(page.getByRole('link', { name: 'Add location' })).toHaveCount(0);
  await page.getByRole('table').getByRole('link', { name: 'JP Nagar' }).click();
  await expect(page).toHaveURL(/\/locations\/loc_jpnagar$/);
  await expect(page.getByRole('heading', { level: 1, name: 'JP Nagar' })).toBeVisible();
  expect((await page.goto('/locations/loc_jpnagar/edit'))?.status()).toBe(403);
});

test('dark store vendor sets no hours and no area', async ({ page }) => {
  await signIn(page, DARK_STORE, undefined, '/login?next=%2Flocations%2Floc_church%2Fedit');
  await expect(page.getByLabel('Location name')).toHaveValue('Church Street');
  await expect(radius(page)).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'Monday open' })).toHaveCount(0);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 760 }, hasTouch: true });

  test('the form fits, and leaving with changes asks', async ({ page }) => {
    await signIn(page, OWNER, undefined, '/login?next=%2Flocations%2Floc_jpnagar%2Fedit');
    await page.getByLabel('Location name').fill('JP Nagar 2');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(page).toHaveURL(/\/locations$/);
  });
});
