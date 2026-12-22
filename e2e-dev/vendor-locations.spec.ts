import {
  expect,
  test,
  type APIRequestContext,
  type BrowserContext,
  type Page
} from '@playwright/test';
import { CITY, createApprovedVendor, setCityLive, type ApprovedVendor } from './approved-vendor';
import { newTestMobile } from './dev-env';
import { savePassword, signIn } from './portal';
import { eastOf, vendorsDeliveringTo, type Point } from './serviceability';

// KAN-325 (VND-I4): business profile and locations against the REAL dev stack: browser -> vendor web
// (AUTH_MODE=laravel) -> Kong -> qc-backend, and what customers get from the serviceability check. One new
// approved vendor per run; its locations are removed at the end. See e2e-dev/README.md.

test.describe.configure({ mode: 'serial' });

const PASSWORD = `Owner-${Date.now()}x`;
const MAIN = 'Kavaratti Main';
const SECOND = 'Kavaratti Jetty';

let vendor: ApprovedVendor;
let context: BrowserContext;
let page: Page;
/** Without any session, like a customer who has not signed in. */
let customer: APIRequestContext;

interface Saved extends Point {
  id: string;
  name: string;
  radius_km: number;
  status: string;
}
const saved = async (name: string): Promise<Saved> => {
  const answer = await page.request.get('/api/backend/vendor/v1/partners/locations');
  const { data } = (await answer.json()) as { data: Saved[] };
  const found = data.find((location) => location.name === name);
  expect(found, `${name} is saved`).toBeDefined();
  return found!;
};
const idsFor = async (place: Point) =>
  (await vendorsDeliveringTo(customer, place)).map(({ id }) => id);

const row = (name: string) =>
  page.getByRole('table', { name: 'Locations' }).getByRole('row').filter({ hasText: name });
const takingOrders = (name: string) =>
  row(name).getByRole('switch', { name: `Taking orders at ${name}` });
const save = (name: string) => page.getByRole('button', { name }).click();

const latitude = () => page.getByLabel('Latitude');
/** Google's map is a group, the drawn test map a button. */
const map = () =>
  page.getByRole('group', { name: /^Map/ }).or(page.getByRole('button', { name: /^Map[. ]/ }));

/** Is there a map in this environment? Without its keys the position is typed. */
async function hasMap(): Promise<boolean> {
  await expect(map().or(latitude())).toBeVisible({ timeout: 30_000 });
  if ((await latitude().count()) > 0) return false;
  await expect(page.getByText('Loading map…')).toHaveCount(0, { timeout: 30_000 });
  return true;
}

/** Taps the map this far right of its middle, or types a place about 1 km east for every 20 pixels. */
async function placePin(right: number) {
  if (await hasMap()) {
    const box = (await map().boundingBox())!;
    await map().click({ position: { x: box.width / 2 + right, y: box.height / 2 + 40 } });
  } else {
    const point = eastOf(CITY, right / 20);
    await latitude().fill(point.latitude.toFixed(6));
    await page.getByLabel('Longitude').fill(point.longitude.toFixed(6));
    await page.getByLabel('Longitude').blur();
  }
  await expect(page.getByLabel('Deliver up to (km)', { exact: true })).toHaveValue('3');
}

async function openAllDay() {
  await page.getByRole('switch', { name: 'Monday open' }).click();
  await page.getByRole('checkbox', { name: /24 hours/ }).click();
  await page.getByRole('button', { name: 'Copy Monday to all days' }).click();
}

test.beforeAll(async ({ browser, playwright }) => {
  setCityLive(true);
  vendor = await createApprovedVendor();
  context = await browser.newContext();
  page = await context.newPage();
  customer = await playwright.request.newContext();
});

test.afterAll(async () => {
  // First, and always: no customer may get a test shop, also after a run that broke.
  setCityLive(false);
  await customer?.dispose();
  await context?.close();
});

test('a new vendor signs in and sees its own profile, and changes the shop phone', async () => {
  await savePassword(page, vendor.owner.inviteLink, PASSWORD);
  await expect(page.getByText('Password set. Sign in with your new password.')).toBeVisible();
  await signIn(page, vendor.owner.mobile, PASSWORD, '/login?next=%2Fprofile');
  await expect(page).toHaveURL(/\/profile$/);
  const main = page.getByRole('main');
  await expect(main).toContainText(vendor.shop.shopName);
  await expect(main).toContainText(/Vendor number VN-\d{6}/);
  await expect(main).toContainText(CITY.name);
  await expect(page.getByRole('heading', { name: 'Get ready to sell' })).toBeVisible();
  // The bank account never leaves the backend in full.
  await expect(main).toContainText(vendor.shop.account.slice(-4));
  const profile = await page.request.get('/api/backend/vendor/v1/partners/profile');
  expect(await profile.text()).not.toContain(vendor.shop.account);

  await main.getByRole('link', { name: 'Edit' }).first().click();
  const phone = newTestMobile();
  await page.getByLabel('Phone').fill(phone);
  await save('Save changes');
  await expect(page).toHaveURL(/\/profile$/);
  await page.reload();
  await expect(main).toContainText(`${phone.slice(0, 5)} ${phone.slice(5)}`);
});

test('the first location starts with the address of the application and takes orders', async () => {
  await page.goto('/locations');
  await page.getByRole('link', { name: 'Add location' }).click();
  await expect(page.getByLabel('Building and street')).toHaveValue('Test jetty 2');
  await page.getByLabel('Location name').fill(MAIN);
  await placePin(0);
  await openAllDay();
  await save('Add location');
  await expect(page.getByText(`${MAIN} is ready.`)).toBeVisible();

  const main = await saved(MAIN);
  expect(await idsFor(main), 'switched off').not.toContain(main.id);
  await takingOrders(MAIN).click();
  await expect(takingOrders(MAIN)).toBeChecked();
  expect(await vendorsDeliveringTo(customer, main)).toContainEqual(
    expect.objectContaining({
      id: main.id,
      shop_name: vendor.shop.shopName,
      open_now: true,
      eta_minutes: 45
    })
  );
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Business details' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Get ready to sell' })).toHaveCount(0);
});

test('a second location delivers inside its radius, and not outside', async () => {
  await page.goto('/locations/new');
  await page.getByLabel('Location name').fill(SECOND);
  await page.getByLabel('Building and street').fill('Test jetty 9');
  await page.getByLabel('Area', { exact: true }).fill('Kavaratti North');
  await page.getByLabel('Pincode').fill('682555');
  await placePin(60);
  await page.getByLabel('Deliver up to (km)', { exact: true }).fill('2');
  await page.getByLabel('Delivery time').click();
  await page.getByRole('option', { name: '30 minutes' }).click();
  await openAllDay();
  await save('Add location');
  await takingOrders(SECOND).click();
  await expect(takingOrders(SECOND)).toBeChecked();

  const second = await saved(SECOND);
  expect(second).toMatchObject({ radius_km: 2, status: 'open' });
  expect(await vendorsDeliveringTo(customer, eastOf(second, 1.9))).toContainEqual(
    expect.objectContaining({ id: second.id, eta_minutes: 30, open_now: true })
  );
  expect(await idsFor(eastOf(second, 2.1))).not.toContain(second.id);
});

test('edit: a larger radius and a moved pin count for customers at once', async () => {
  const before = await saved(SECOND);
  await row(SECOND)
    .getByRole('button', { name: `Actions for ${SECOND}` })
    .click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Deliver up to (km)', { exact: true }).fill('4');
  await save('Save changes');
  await expect(page).toHaveURL(/\/locations$/);
  expect(await idsFor(eastOf(before, 3.9))).toContain(before.id);

  await page.goto(`/locations/${before.id}/edit`);
  if (await hasMap()) {
    await map().click({ position: { x: 60, y: 200 } });
  } else {
    await page.getByLabel('Longitude').fill((before.longitude - 0.02).toFixed(6));
  }
  await save('Save changes');
  // Over 100 m: the form asks first.
  await page.getByRole('dialog').getByRole('button', { name: /^Save/ }).click();
  await expect(page).toHaveURL(/\/locations$/);
  const after = await saved(SECOND);
  expect(after.longitude).toBeLessThan(before.longitude);
  expect(await idsFor(eastOf(after, -3.9))).toContain(before.id);
  expect(await idsFor(eastOf(before, 3.9))).not.toContain(before.id);
});

test('all areas are on one map, when there is one', async () => {
  await page.goto('/locations?view=map');
  const areas = page.getByLabel(/^Map of your delivery areas: /);
  await expect(areas.or(page.getByText('The map is not available yet.'))).toBeVisible();
  if ((await areas.count()) > 0) {
    await expect(areas).toHaveAccessibleName(new RegExp(`${SECOND} 4 km`));
    await expect(areas).toContainText(MAIN);
    await expect(page.getByText("The map didn't load.")).toHaveCount(0);
  }
});

test('Google finds a street in the city and puts the pin there', async () => {
  await page.goto('/locations/new');
  const google = (await hasMap()) && (await page.locator('.gm-style').count()) > 0;
  test.skip(!google, 'The Google keys are not on dev yet (qc-gitops docs/google-maps.md).');
  const pin = page.locator('gmp-advanced-marker');
  await expect(pin).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Search your shop address' }).fill('Kavaratti');
  await page.getByRole('option').first().click();
  await expect(pin).toHaveCount(1);
  await expect(page.getByLabel('Deliver up to (km)', { exact: true })).toHaveValue('3');
});

test('a location that is switched off or removed is gone for customers', async () => {
  const [main, second] = [await saved(MAIN), await saved(SECOND)];
  await page.goto('/locations');
  for (const { id, name, latitude: lat, longitude } of [main, second]) {
    await takingOrders(name).click();
    await page.getByRole('button', { name: 'Stop orders' }).click();
    await expect(takingOrders(name)).not.toBeChecked();
    expect(await idsFor({ latitude: lat, longitude })).not.toContain(id);

    await row(name)
      .getByRole('button', { name: `Actions for ${name}` })
      .click();
    await page.getByRole('menuitem', { name: 'Remove' }).click();
    await page.getByRole('button', { name: 'Remove location' }).click();
    await expect(page.getByText(`${name} removed`)).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Add your first shop location' })).toBeVisible();
});
