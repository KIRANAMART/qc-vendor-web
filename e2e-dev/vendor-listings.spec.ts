import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { CITY, createApprovedVendor, setCityLive, type ApprovedVendor } from './approved-vendor';
import { waitForSms } from './dev-env';
import { drawPhoto } from './photos';
import { endAccessToken, savePassword, signIn, waitForCalls } from './portal';
import { BACK, checkFirst, fillForm, FRONT, pickPhoto, sendForm, uploaded } from './request-form';
import { StaffPortal } from './staff-portal';

// KAN-383 (CAT-I4): vendor listings and requests for new products across the vendor web and the admin web, both
// against the REAL dev stack. One new vendor with two locations per run. See e2e-dev/README.md for what it leaves.

test.describe.configure({ mode: 'serial' });

const PASSWORD = `Owner-${Date.now()}x`;
const MAIN = 'Kavaratti Main';
const SECOND = 'Kavaratti Jetty';
const letters = () =>
  Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join(
    ''
  );
const run = `${letters()} ${letters()}`;
const PRODUCT = `Listing Snack ${run}`;
/** Close to the first name, so our staff see the product next to it. */
const AGAIN = `${PRODUCT} masala`;
const UNWANTED = `Unwanted Item ${run}`;

let vendor: ApprovedVendor;
let context: BrowserContext;
let page: Page;
let staff: StaffPortal;

const photo = (what: string, color: string, options = {}) =>
  drawPhoto(page, `${run}-${what}.jpg`.toLowerCase().replace(' ', '-'), color, options);
const products = () => page.getByRole('table', { name: 'Products' });
const productRow = (size: string) =>
  products().getByRole('row').filter({ hasText: PRODUCT }).filter({ hasText: size });
const picker = () => page.getByRole('combobox', { name: 'Location' });
const showLocation = async (name: string) => {
  if ((await picker().textContent())?.includes(name)) return;
  await picker().click();
  await page.getByRole('option', { name, exact: true }).click();
  // Until then the rows are still those of the other location.
  await expect(picker()).toContainText(name);
};
/** Nothing is ticked beforehand: these locations are not open. */
const tickLocation = (name: string) =>
  page.getByRole('checkbox', { name: new RegExp(`^${name}`) }).click();
const openMenu = (size: string) =>
  page.getByRole('button', { name: `Actions for ${PRODUCT}, ${size}` }).click();
/** Has this picture really arrived? */
const loads = (image: ReturnType<Page['locator']>) =>
  expect
    .poll(() => image.evaluate((one: HTMLImageElement) => one.complete && one.naturalWidth > 0))
    .toBe(true);

/** Only name, address and pin: no hours, so no customer can order there. */
async function addLocation(name: string, east: number) {
  const status = await page.evaluate(
    async (body) =>
      (
        await fetch('/api/backend/vendor/v1/partners/locations', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body)
        })
      ).status,
    {
      name,
      building_street: 'Test jetty 2',
      area: 'Kavaratti',
      pincode: '682555',
      latitude: CITY.latitude,
      longitude: CITY.longitude + east,
      landmark: null,
      contact_name: 'Test Contact',
      contact_phone: `+91${vendor.owner.mobile}`,
      radius_km: null,
      delivery_minutes: null,
      hours: null,
      closures: []
    }
  );
  expect(status, name).toBe(201);
}

test.beforeAll(async ({ browser }) => {
  test.setTimeout(180_000);
  // Makes the city if it is missing. It stays closed: this test needs no customers.
  setCityLive(false);
  vendor = await createApprovedVendor();
  context = await browser.newContext();
  page = await context.newPage();
  staff = await StaffPortal.signIn(browser);
  await savePassword(page, vendor.owner.inviteLink, PASSWORD);
  await expect(page.getByText('Password set. Sign in with your new password.')).toBeVisible();
  await signIn(page, vendor.owner.mobile, PASSWORD, '/login?next=%2Fproducts');
  await expect(page).toHaveURL(/\/products$/);
  await addLocation(MAIN, 0);
  await addLocation(SECOND, 0.01);
});

test.afterAll(async () => {
  // Always, also after a run that broke: customers never see a test product.
  await staff?.hideProducts(PRODUCT);
  await staff?.close();
  await context?.close();
});

let first = '';

test('the vendor asks for a product we do not have, with a 9 MB photo', async () => {
  await page.goto('/products');
  await expect(page.getByText(/^No products/)).toBeVisible();
  await checkFirst(page, PRODUCT);
  await fillForm(page, { size: '100', mrp: '40' });

  const small = await photo('small', 'gray', { side: 480 });
  await pickPhoto(page, BACK, small);
  await expect(page.getByText('Too small, 480 px. Needs 800 px')).toBeVisible();
  // Heavier than any limit on the way may be: ours is 10 MB.
  const heavy = await photo('front', 'teal', { side: 4600, noise: true });
  expect(heavy.buffer.length).toBeGreaterThan(8 * 1024 * 1024);
  expect(heavy.buffer.length).toBeLessThan(10 * 1024 * 1024);
  await pickPhoto(page, FRONT, heavy);
  await pickPhoto(page, BACK, await photo('back', 'tomato'));
  await expect(uploaded(page)).toHaveCount(2, { timeout: 60_000 });

  await tickLocation(MAIN);
  first = await sendForm(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(PRODUCT);
  // After a reload the photos come from the private bucket.
  await page.reload();
  await loads(page.getByRole('main').locator('img').first());

  await page.goto('/products?status=waiting');
  await expect(page.getByRole('table').getByRole('row').nth(1)).toContainText(PRODUCT);
});

test('our staff find it in the approval queue and approve it', async () => {
  await staff.openFromQueue(PRODUCT, vendor.shop.shopName, first);
  const sent = staff.page.getByRole('table', { name: 'What the vendor sent' });
  await expect(sent).toContainText('100 g');
  await sent.getByRole('button', { name: 'Open photo 1 of the vendor' }).click();
  await loads(staff.page.getByRole('dialog').locator('img').first());
  await staff.page.keyboard.press('Escape');
  await staff.approveAsNew(PRODUCT);
  await waitForSms(vendor.owner.mobile, new RegExp(`${PRODUCT} is approved`));
});

test('the vendor sees the answer, and sells it where the request said', async () => {
  await page.goto(`/products/requests/${first}`);
  await expect(page.getByText(/^Approved on/)).toBeVisible();
  await expect(page.getByRole('main')).toContainText('in your products at 1 location');
  await page.getByRole('link', { name: 'Go to my products' }).click();
  await showLocation(MAIN);
  await expect(productRow('100 g')).toContainText('To finish');
  await expect(productRow('100 g')).toContainText('Needs price and stock');
  // The photo of the vendor, now in our library and made small by the queue worker.
  await expect
    .poll(
      async () => {
        await page.reload();
        await expect(productRow('100 g')).toBeVisible();
        return productRow('100 g').locator('img').count();
      },
      { timeout: 60_000, message: 'No shop photo. Is the worker running (queue "media")?' }
    )
    .toBe(1);
  await loads(productRow('100 g').locator('img'));
  await showLocation(SECOND);
  await expect(page.getByText('No products at this location yet')).toBeVisible();
});

test('a product of our catalog is added at the other location, once', async () => {
  await page.goto('/products/catalog');
  await page.getByRole('searchbox').fill(PRODUCT);
  await page.getByRole('button', { name: `Add a location for ${PRODUCT}` }).click();
  const panel = page.getByRole('dialog');
  await tickLocation(SECOND);
  await panel.getByRole('button', { name: 'Add 1 size' }).click();
  await expect(page.getByText(/^1 size added/)).toBeVisible();
  await expect(page.getByRole('table', { name: 'Catalog' })).toContainText('You sell it');

  await page.goto('/products?status=to_finish');
  await showLocation(SECOND);
  await expect(productRow('100 g')).toHaveCount(1);
});

test('several pages at once after 15 minutes do not end the session', async () => {
  await waitForCalls(page);
  await endAccessToken(page);
  const paths = ['/products', '/products/catalog', '/products/requests', '/locations'];
  const opened = await page.evaluate(
    (all) => Promise.all(all.map(async (path) => new URL((await fetch(path)).url).pathname)),
    paths
  );
  expect(opened).toEqual(paths);
  await page.goto('/products');
  await expect(picker()).toBeVisible();
});

let second = '';
let retry = '';

test('a rejected request is sent again with one old and one new photo', async () => {
  await checkFirst(page, AGAIN);
  await fillForm(page, { size: '200', mrp: '75' });
  const [front, back] = [await photo('again-front', 'teal'), await photo('again-back', 'black')];
  // Filling in the form took more than 15 minutes: both photos have to renew the same session.
  await endAccessToken(page);
  await Promise.all([pickPhoto(page, FRONT, front), pickPhoto(page, BACK, back)]);
  await expect(uploaded(page)).toHaveCount(2);
  await tickLocation(MAIN);
  await tickLocation(SECOND);
  second = await sendForm(page);

  const message = 'The back of the pack is not readable';
  await staff.open(second);
  await staff.reject('Photos not usable', message);
  await waitForSms(vendor.owner.mobile, new RegExp(`${AGAIN} was not added`));

  await page.reload();
  await expect(page.getByRole('main')).toContainText(message);
  await page.getByRole('link', { name: 'Fix and send again' }).click();
  await expect(page.getByText('Sent last time')).toHaveCount(2);
  await page.getByRole('button', { name: `Remove ${BACK}` }).click();
  await pickPhoto(page, BACK, await photo('again-back-2', 'tomato'));
  await expect(uploaded(page)).toHaveCount(1);
  retry = await sendForm(page, 'Send again');
  expect(retry).not.toBe(second);
  await page.goto(`/products/requests/${second}`);
  await expect(page.getByRole('link', { name: retry })).toBeVisible();
});

test('our staff add it to the product we have: a new size for the vendor', async () => {
  await staff.open(retry);
  await staff.addToExisting(PRODUCT);
  await page.goto(`/products/requests/${retry}`);
  await expect(page.getByText(/We already had this product as/)).toContainText(PRODUCT);
  await page.goto('/products?status=to_finish');
  for (const place of [MAIN, SECOND]) {
    await showLocation(place);
    await expect(productRow('200 g')).toContainText('Needs price and stock');
  }
});

test('taken back: gone from the queue, or too late when our staff were faster', async () => {
  await waitForCalls(page);
  await checkFirst(page, UNWANTED);
  await fillForm(page, { size: '500', mrp: '99' });
  await pickPhoto(page, FRONT, await photo('unwanted-front', 'purple'));
  await pickPhoto(page, BACK, await photo('unwanted-back', 'navy'));
  await expect(uploaded(page)).toHaveCount(2);
  await tickLocation(MAIN);
  const number = await sendForm(page);
  const takeBack = async () => {
    await page.getByRole('button', { name: 'Take back' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Take back' }).click();
  };
  await takeBack();
  await expect(page.getByText('Request taken back')).toBeVisible();
  await staff.open(number);
  await expect(staff.page.getByRole('main')).toContainText('Withdrawn');
  await expect(staff.page.getByRole('button', { name: 'Reject' })).toHaveCount(0);

  await page.getByRole('link', { name: `Send ${UNWANTED} again` }).click();
  await expect(page.getByText('Sent last time')).toHaveCount(2);
  const next = await sendForm(page, 'Send again');
  await staff.open(next);
  await staff.reject('Outside our categories', 'We do not sell this');
  await takeBack();
  await expect(page.getByText('We have just decided on this request.')).toBeVisible();
  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(page.getByRole('main')).toContainText('Outside our categories');
  await expect(page.getByRole('link', { name: 'Fix and send again' })).toHaveCount(0);
});

test('a product is removed at one location, copied back, and stopped by us', async () => {
  await page.goto('/products');
  await showLocation(SECOND);
  await openMenu('200 g');
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText(`${PRODUCT}, 200 g removed`)).toBeVisible();
  await expect(productRow('200 g')).toHaveCount(0);
  await showLocation(MAIN);
  await openMenu('200 g');
  await page.getByRole('menuitem', { name: 'Copy to other locations' }).click();
  await page.getByRole('button', { name: 'Copy to 1 location' }).click();
  await expect(page.getByText('1 product added at 1 other location')).toBeVisible();
  await showLocation(SECOND);
  await expect(productRow('200 g')).toHaveCount(1);

  await staff.hideProducts(PRODUCT);
  await page.goto('/products?status=stopped');
  await expect(productRow('100 g')).toContainText('Stopped by us');
  await page.goto('/products/catalog');
  await page.getByRole('searchbox').fill(PRODUCT);
  await expect(page.getByText("We don't have this product yet")).toBeVisible();
  await expect(page.getByRole('button', { name: PRODUCT })).toHaveCount(0);
});
