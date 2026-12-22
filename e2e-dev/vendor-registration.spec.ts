import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { newTestEmail, newTestMobile, waitForSmsCode } from './dev-env';
import {
  TEST_CITY,
  ensureTestCity,
  fakePdf,
  largePdf,
  newTestShop,
  pdfFile,
  pngFile,
  type TestFile
} from './test-shop';

// KAN-324 (VND-I3): vendor registration against the REAL dev stack: browser -> vendor web
// (AUTH_MODE=laravel) -> Kong -> qc-backend, with the files in the private bucket. One new shop per run
// registers, uploads its KYC files, submits and sees the status. It stays "submitted" (no vendor, no
// login); reject it in the admin web if it is in the way. Codes come from the API log (SMS_DRIVER=log).

test.describe.configure({ mode: 'serial' });

const mobile = newTestMobile();
const shop = newTestShop();
const APPLICATION_API = '/api/backend/vendor/v1/partners/application';
/** The backend sends a new code to the same number after 30 seconds. */
const RESEND_MS = 31_000;
const MB = 1024 * 1024;

let context: BrowserContext;
let page: Page;
let firstCode = '';
let firstCodeAt = 0;

const next = () => page.getByRole('button', { name: 'Save and continue' }).click();
const slot = (name: string) => page.getByRole('group', { name: `${name} file` });
const choose = (name: string, file: TestFile) =>
  page.getByLabel(`Choose ${name} file`).setInputFiles(file);

async function upload(name: string, file: TestFile) {
  await choose(name, file);
  await expect(slot(name)).toContainText('✓ Uploaded', { timeout: 60_000 });
  await expect(slot(name)).toContainText(file.name);
}

async function askForCode() {
  await page.getByLabel('Your mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByRole('heading', { name: 'Enter the code' })).toBeVisible();
}

test.beforeAll(async ({ browser }) => {
  ensureTestCity();
  context = await browser.newContext();
  page = await context.newPage();
});

test.afterAll(() => context.close());

test('the mobile is confirmed by SMS code; the session opens the application, not the portal', async () => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Register your shop' }).click();
  await askForCode();
  firstCodeAt = Date.now();
  firstCode = await waitForSmsCode(mobile);

  await page.getByLabel('One-time code').fill(firstCode === '000000' ? '111111' : '000000');
  await expect(page.getByText('That code is wrong. 4 tries left.')).toBeVisible();
  await page.getByLabel('One-time code').fill(firstCode);
  await expect(page).toHaveURL(/\/register\/business$/);

  const session = (await context.cookies()).find((c) => c.name === 'qc_vnd_app');
  expect(session?.httpOnly && session.secure).toBe(true);
  expect(session?.value).toMatch(/^qcvp_/);

  await page.goto('/orders');
  await expect(page).toHaveURL(/\/login\?next=%2Forders$/);
});

test('business and owner are saved in the backend', async () => {
  await page.goto('/register/business');
  await page.getByLabel('Shop name').fill(shop.shopName);
  await page.getByLabel('Legal name').fill(shop.legalName);
  await page.getByLabel('Business type').click();
  await page.getByRole('option', { name: 'Proprietorship' }).click();
  await page.getByLabel('City').click();
  await page.getByRole('option', { name: TEST_CITY }).click();
  await page.getByLabel('Building and street').fill('Test jetty 2');
  await page.getByLabel('Area').fill('Test Area');
  await page.getByLabel('Pincode').fill('682555');
  await page.getByRole('checkbox', { name: 'Grocery' }).click();
  await page.getByLabel('Own delivery').check();
  await next();

  await expect(page).toHaveURL(/\/register\/owner$/);
  await page.getByLabel('Full name').fill(shop.owner);
  await page.getByLabel('Email').fill(newTestEmail('applicant'));
  await next();
  await expect(page).toHaveURL(/\/register\/documents$/);

  // A new page load reads everything from the backend.
  await page.goto('/register/business');
  await expect(page.getByLabel('Shop name')).toHaveValue(shop.shopName);
  await expect(page.getByLabel('City')).toContainText(TEST_CITY);
});

test('KYC files land in the private bucket', async ({ playwright }) => {
  await page.goto('/register/documents');
  await page.getByLabel('GSTIN').fill(shop.gstin);
  await expect(page.getByLabel('PAN', { exact: true })).toHaveValue(shop.pan);
  await page.getByLabel('Licence number').fill(shop.fssai);
  await page.getByLabel('Valid until').fill(`${new Date().getFullYear() + 2}-03-31`);
  await page.getByLabel('Type of proof').click();
  await page.getByRole('option', { name: 'Electricity bill' }).click();

  // The backend looks inside the file, and deletes it.
  await choose('GST certificate', fakePdf('web-page.pdf'));
  await expect(slot('GST certificate')).toContainText('This is not a PDF, JPG or PNG file.');

  await upload('GST certificate', pdfFile('gst.pdf', 'GST ONE'));
  await upload('PAN card', pdfFile('पैन कार्ड.pdf'));
  // Close to the 5 MB limit: every hop on the way must let it through.
  await upload('FSSAI licence', largePdf('fssai.pdf', 4.9 * MB));
  await upload('address proof', pngFile('bill.png'));
  await upload('GST certificate', pdfFile('gst-new.pdf', 'GST TWO'));

  // "View" goes to a link of the bucket that ends after 5 minutes.
  const view = await slot('GST certificate')
    .getByRole('link', { name: 'View GST certificate' })
    .getAttribute('href');
  const answer = await page.request.get(view!, { maxRedirects: 0 });
  expect(answer.status()).toBe(303);
  const link = new URL(answer.headers()['location']!);
  expect(link.searchParams.has('X-Amz-Signature'), 'files are in the bucket').toBe(true);
  expect(Number(link.searchParams.get('X-Amz-Expires'))).toBeLessThanOrEqual(300);

  // A visitor without any session: the signed link opens, everything else is closed.
  const stranger = await playwright.request.newContext();
  const signed = await stranger.get(link.href);
  expect(signed.status()).toBe(200);
  expect(signed.headers()['content-type']).toBe('application/pdf');
  expect((await signed.body()).toString()).toContain('GST TWO');
  const bare = new URL(link);
  bare.search = '';
  expect([401, 403, 404]).toContain((await stranger.get(bare.href)).status());
  const closed = await stranger.get(new URL(view!, page.url()).href, { maxRedirects: 0 });
  expect(closed.headers()['location']).toBe('/register?reason=ended');
  await stranger.dispose();

  await next();
  await expect(page).toHaveURL(/\/register\/bank$/);
});

test('bank account: only the format is checked, and the number is masked afterwards', async () => {
  await page.goto('/register/bank');
  await page.getByLabel('Account holder name').fill(shop.legalName);
  await page.getByLabel('Account number', { exact: true }).fill('12345678');
  await page.getByLabel('Type the account number again').fill('12345678');
  await page.getByLabel('IFSC').fill('HDFC1001234');
  await upload('bank proof', pdfFile('cheque.pdf'));
  await next();
  await expect(page.getByText('Enter 9 to 18 digits')).toBeVisible();
  await expect(page.getByText(/IFSC has 11 letters and numbers/)).toBeVisible();

  // The backend has the same rules, also without our form.
  const refused = await page.request.patch(`${APPLICATION_API}/bank`, {
    data: {
      bank_account_name: shop.legalName,
      bank_account_number: '12345678',
      bank_account_number_confirmation: '12345678',
      bank_ifsc: 'HDFC1001234',
      complete: true
    },
    headers: { Origin: new URL(page.url()).origin }
  });
  expect(refused.status()).toBe(400);
  const { errors } = (await refused.json()) as { errors: { field: string }[] };
  expect(errors.map((e) => e.field).toSorted()).toEqual(['bank_account_number', 'bank_ifsc']);

  await page.getByLabel('Account number', { exact: true }).fill(shop.account);
  await page.getByLabel('Type the account number again').fill(shop.account);
  await page.getByLabel('IFSC').fill(shop.ifsc);
  await next();
  await expect(page).toHaveURL(/\/register\/review$/);
  await expect(page.getByText(`••••••••${shop.account.slice(-4)}`)).toBeVisible();
  const saved = await page.request.get(APPLICATION_API);
  expect(await saved.text()).not.toContain(shop.account);
});

test('submit, then the status page shows the number and nothing can change any more', async () => {
  await page.goto('/register/review');
  await page.getByRole('checkbox', { name: /These details and files are true/ }).click();
  await page.getByRole('checkbox', { name: /I agree to the vendor terms/ }).click();
  await page.getByRole('button', { name: 'Submit application' }).click();

  await expect(page).toHaveURL(/\/application$/);
  await expect(page.getByRole('heading', { name: 'We got your application' })).toBeVisible();
  await expect(page.getByText(new RegExp(`VA-\\d{6} · ${shop.shopName}`))).toBeVisible();

  await page.goto('/register/business');
  await expect(page).toHaveURL(/\/application$/);
  const late = await page.request.patch(`${APPLICATION_API}/owner`, {
    data: { owner_name: 'Someone Else', complete: true },
    headers: { Origin: new URL(page.url()).origin }
  });
  expect(late.status()).toBe(409);
});

test('coming back later with a new code opens the same status', async () => {
  await page.getByRole('button', { name: 'Exit' }).click();
  await expect(page).toHaveURL(/\/register\?reason=saved$/);
  expect((await context.cookies()).some((c) => c.name === 'qc_vnd_app')).toBe(false);

  await page.waitForTimeout(Math.max(0, firstCodeAt + RESEND_MS - Date.now()));
  await askForCode();
  await page.getByLabel('One-time code').fill(await waitForSmsCode(mobile, firstCode));
  await expect(page).toHaveURL(/\/application$/);
  await expect(page.getByRole('heading', { name: 'We got your application' })).toBeVisible();
  await expect(page.getByText(shop.shopName).first()).toBeVisible();
});
