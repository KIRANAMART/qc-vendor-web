import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { createApprovedVendor, setCityLive, type ApprovedVendor } from './approved-vendor';
import { waitForSms } from './dev-env';
import { drawPhoto } from './photos';
import { addLocation, call, savePassword, signIn } from './portal';
import { BACK, checkFirst, fillForm, FRONT, pickPhoto, sendForm, uploaded } from './request-form';
import { StaffPortal } from './staff-portal';

// KAN-449 (PRC-I1): a vendor's own prices against the REAL dev stack, and a second vendor that must never see or change
// them. The product is asked for by the vendor and approved by our staff in the admin web, as in vendor-listings.spec.ts.
// See e2e-dev/README.md for what a run leaves.

test.describe.configure({ mode: 'serial' });

const PASSWORD = `Owner-${Date.now()}x`;
const MAIN = 'Kavaratti Main';
const SECOND = 'Kavaratti Jetty';
const letters = Array.from({ length: 6 }, () =>
  String.fromCharCode(65 + Math.floor(Math.random() * 26))
).join('');
const PRODUCT = `Price Snack ${letters}`;
/** MRP 40 rupees; vendors may go 60% below it (the default limit). */
const SIZE = `${PRODUCT}, 100 g`;

interface Price {
  listing_id: string;
  price_paise: number | null;
  mrp_paise: number;
  version: number;
}

let vendor: ApprovedVendor;
let context: BrowserContext;
let page: Page;
let staff: StaffPortal;

const box = () =>
  page
    .getByRole('table', { name: 'Prices' })
    .getByRole('textbox', { name: `Your price for ${SIZE}` });
const row = () => page.getByRole('table', { name: 'Prices' }).getByRole('row').nth(1);
const saveBar = () => page.getByRole('region', { name: 'Unsaved changes' });
const save = async (paise: string) => {
  await box().fill(paise);
  await saveBar().getByRole('button', { name: 'Save 1 price' }).click();
};
const showLocation = async (name: string) => {
  const picker = page.getByRole('combobox', { name: 'Location' });
  if ((await picker.textContent())?.includes(name)) return;
  await picker.click();
  await page.getByRole('option', { name, exact: true }).click();
  await expect(picker).toContainText(name);
};
const openMenu = async (item: string) => {
  await page.getByRole('button', { name: `Actions for ${SIZE}` }).click();
  await page.getByRole('menuitem', { name: item }).click();
};
const photo = (what: string, color: string) =>
  drawPhoto(page, `price-${letters}-${what}.jpg`.toLowerCase(), color);

/** A new vendor whose owner is signed in, with one location. */
async function openVendor(browser: Browser) {
  const made = await createApprovedVendor();
  const session = await browser.newContext();
  const tab = await session.newPage();
  await savePassword(tab, made.owner.inviteLink, PASSWORD);
  await expect(tab.getByText('Password set. Sign in with your new password.')).toBeVisible();
  await signIn(tab, made.owner.mobile, PASSWORD, '/login?next=%2Fprices');
  await expect(tab).toHaveURL(/\/prices$/);
  await addLocation(tab, made.owner.mobile, MAIN);
  return { vendor: made, context: session, page: tab };
}

test.beforeAll(async ({ browser }) => {
  test.setTimeout(180_000);
  // Makes the city if it is missing. It stays closed: this test needs no customers.
  setCityLive(false);
  ({ vendor, context, page } = await openVendor(browser));
  await addLocation(page, vendor.owner.mobile, SECOND, 0.01);
  staff = await StaffPortal.signIn(browser);
  await checkFirst(page, PRODUCT);
  await fillForm(page, { size: '100', mrp: '40' });
  await pickPhoto(page, FRONT, await photo('front', 'teal'));
  await pickPhoto(page, BACK, await photo('back', 'tomato'));
  await expect(uploaded(page)).toHaveCount(2, { timeout: 60_000 });
  for (const name of [MAIN, SECOND])
    await page.getByRole('checkbox', { name: new RegExp(`^${name}`) }).click();
  await staff.open(await sendForm(page));
  await staff.approveAsNew(PRODUCT);
});

test.afterAll(async () => {
  // Always, also after a run that broke: customers never see a test product.
  await staff?.hideProducts(PRODUCT);
  await staff?.close();
  await context?.close();
});

test('the vendor sets its first price; above the MRP and far below it are refused', async () => {
  await page.goto('/prices');
  await showLocation(MAIN);
  await box().fill('41');
  await expect(row()).toContainText('More than the MRP of ₹40.00.');
  await expect(saveBar().getByRole('button', { name: 'Save' })).toBeDisabled();
  // The lowest price is 16 rupees.
  await box().fill('15.99');
  await expect(row().getByRole('alert')).toBeVisible();
  await expect(saveBar().getByRole('button', { name: 'Save' })).toBeDisabled();

  await save('36.50');
  await expect(page.getByText('1 price saved')).toBeVisible();
  await expect(saveBar()).toHaveCount(0);
  await page.reload();
  await expect(box()).toHaveValue('36.50');
  await page.goto('/products');
  await showLocation(MAIN);
  // The stock comes with KAN-84.
  await expect(page.getByRole('table', { name: 'Products' })).toContainText('₹36.50');
});

test('a price that moves by more than half is asked first, and the history keeps both', async () => {
  await page.goto('/prices');
  await showLocation(MAIN);
  await save('17');
  const question = page.getByRole('dialog', { name: 'Is ₹17.00 right?' });
  await question.getByRole('button', { name: 'Change it' }).click();
  await save('34');
  await expect(page.getByText('1 price saved')).toBeVisible();
  await openMenu('Price history');
  const history = page.getByRole('dialog');
  await expect(history.getByText('₹36.50 to ₹34.00')).toBeVisible();
});

test('a price saved in another tab is not written over', async () => {
  const listing = (await call(page, 'GET', '/pricing/prices')).body.data as Price[];
  const mine = listing.find((price) => price.price_paise === 3400)!;
  await page.goto('/prices');
  await showLocation(MAIN);
  await box().fill('35');
  const other = await call(page, 'POST', '/pricing/prices', {
    prices: [{ listing_id: mine.listing_id, price_paise: 3300, version: mine.version }]
  });
  expect(other.body.data.failed).toEqual([]);
  await saveBar().getByRole('button', { name: 'Save 1 price' }).click();
  await expect(page.getByText('1 price was not saved.')).toBeVisible();
  await page.reload();
  await expect(box()).toHaveValue('33.00');
});

test('the price is copied to the other location', async () => {
  await page.goto('/prices');
  await showLocation(MAIN);
  await openMenu('Copy to other locations');
  const dialog = page.getByRole('dialog', { name: 'Copy to other locations' });
  await dialog.getByRole('checkbox', { name: new RegExp(`^${SECOND}`) }).click();
  await dialog.getByRole('button', { name: 'Copy to 1 location' }).click();
  await expect(page.getByText('Price copied to 1 location')).toBeVisible();
  await showLocation(SECOND);
  await expect(box()).toHaveValue('33.00');
});

test('another vendor can not see or change these prices', async ({ browser }) => {
  test.setTimeout(120_000);
  const [mine] = (await call(page, 'GET', '/pricing/prices')).body.data as Price[];
  const id = mine!.listing_id;
  const other = await openVendor(browser);
  try {
    await other.page.goto(`/prices?listing=${id}`);
    await expect(other.page.getByText('No products match')).toBeVisible();
    await expect(other.page.getByText(PRODUCT)).toHaveCount(0);
    for (const panel of ['history', 'mrp']) {
      await other.page.goto(`/prices?${panel}=${id}`);
      await expect(other.page.getByRole('dialog')).toBeVisible();
      await expect(other.page.getByText(PRODUCT)).toHaveCount(0);
    }

    const list = await call(other.page, 'GET', `/pricing/prices?listing_id=${id}`);
    expect([list.status, list.body.data]).toEqual([200, []]);
    expect((await call(other.page, 'GET', `/pricing/prices/${id}/history`)).status).toBe(404);
    const change = await call(other.page, 'POST', '/pricing/prices', {
      prices: [{ listing_id: id, price_paise: 2000 }],
      confirm_unusual: true
    });
    expect(change.body.data.done).toEqual([]);
    expect(change.body.data.failed).toMatchObject([{ code: 'LISTING_NOT_FOUND' }]);
  } finally {
    await other.context.close();
  }
  const after = (await call(page, 'GET', `/pricing/prices?listing_id=${id}`)).body.data as Price[];
  expect(after).toMatchObject([{ price_paise: 3300, version: mine!.version }]);
});

test('a higher printed MRP: photo, check by our staff, and then a higher price', async () => {
  await page.goto('/prices');
  await showLocation(MAIN);
  await box().fill('43');
  await row().getByRole('button', { name: 'My pack shows a higher MRP' }).click();
  const panel = page.getByRole('dialog', { name: 'Ask for a new MRP' });
  await panel.getByLabel('MRP on the pack, ₹').fill('45');
  await panel.locator('input[type=file]').setInputFiles(await photo('mrp', 'navy'));
  await expect(panel.getByText('Uploaded')).toBeVisible({ timeout: 30_000 });
  await panel.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText('Request sent. We answer by SMS')).toBeVisible();
  await expect(panel).toHaveCount(0);
  await page.reload();
  await expect(row()).toContainText('New MRP asked');

  await staff.approveMrp(vendor.shop.shopName, SIZE, '₹45.00');
  await waitForSms(vendor.owner.mobile, new RegExp(`new MRP of ${PRODUCT}`));

  await page.goto('/prices');
  await showLocation(MAIN);
  await expect(row()).toContainText('₹45.00');
  // Old packs may still be there, so the price does not go up by itself.
  await expect(box()).toHaveValue('33.00');
  await save('43');
  await expect(page.getByText('1 price saved')).toBeVisible();
});
