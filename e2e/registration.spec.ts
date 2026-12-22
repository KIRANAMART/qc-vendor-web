import { expect, test, type Page } from '@playwright/test';
import { OWNER, banner } from './helpers';

// KAN-320 (VND-F3): vendor registration, KYC uploads and application status, against the mock
// /vendor/v1/partners backend (AUTH_MODE=mock, src/lib/api/mock-registration-store.ts). Each test
// uses its own mobile number, so they can run side by side.
const CODE = '123456';
const DRAFT = '9800000101'; // Lakshmi, goes on at Documents
const CHANGES = '9800000102'; // FSSAI licence and bank proof to fix
const SUBMITTED = '9800000103';
const APPROVED = '9800000104';
const REJECTED = '9800000105';
const TYPED_CHANGE = '9800000106'; // shop address to correct

const PDF = Buffer.from('%PDF-1.4\n%%EOF\n');
const pdf = (name: string, buffer = PDF) => ({ name, mimeType: 'application/pdf', buffer });
const freshMobile = () => `6${String(Date.now()).slice(-9)}`;
const slot = (page: Page, name: string) => page.getByRole('group', { name: `${name} file` });
const choose = (page: Page, name: string, file: ReturnType<typeof pdf>) =>
  page.getByLabel(`Choose ${name} file`).setInputFiles(file);

async function confirmNumber(page: Page, mobile: string, path = '/register') {
  await page.goto(path);
  await page.getByLabel('Your mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('One-time code').fill(CODE);
}

async function leave(page: Page, button = 'Exit') {
  await page.getByRole('button', { name: button }).click();
  await expect(page).toHaveURL(/\/register\?reason=saved$/);
}

const next = (page: Page) => page.getByRole('button', { name: 'Save and continue' }).click();

test('a new shop registers: five steps, files, submit, status page', async ({ page }) => {
  const mobile = freshMobile();
  await page.goto('/login');
  await page.getByRole('link', { name: 'Register your shop' }).click();
  await expect(page.getByRole('heading', { name: 'Keep these ready' })).toBeVisible();
  await page.getByLabel('Your mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('One-time code').fill('111111');
  await expect(page.getByText('That code is wrong. 4 tries left.')).toBeVisible();
  await page.getByLabel('One-time code').press('1');
  await page.getByLabel('One-time code').fill(CODE);

  // Step 1: errors on the first try, focus on the first wrong field.
  await expect(page).toHaveURL(/\/register\/business$/);
  await expect(page.getByText('Not saved yet')).toBeVisible();
  await next(page);
  await expect(page.getByText('Pick your city')).toBeVisible();
  await expect(page.getByText('Pick at least one')).toBeVisible();
  await expect(page.getByLabel('Shop name')).toBeFocused();
  await page.getByLabel('Shop name').fill('Asha Provision Store');
  await page.getByLabel('Legal name').fill('Asha Provision Store');
  await page.getByLabel('Business type').click();
  await page.getByRole('option', { name: 'Proprietorship' }).click();
  await page.getByLabel('City').click();
  await page.getByRole('option', { name: 'Bengaluru' }).click();
  await page.getByLabel('Building and street').fill('7, Temple Street');
  await page.getByLabel('Area').fill('Malleshwaram');
  await page.getByLabel('Pincode').fill('560 003');
  await page.getByRole('checkbox', { name: 'Basic medicines' }).click();
  await page.getByLabel('Own delivery').check();
  await next(page);

  await expect(page).toHaveURL(/\/register\/owner$/);
  await page.getByLabel('Full name').fill('Asha Pai');
  await page.getByLabel('Email').fill('asha@example.com');
  await next(page);

  // Step 3: only medicines, so a drug licence and no FSSAI.
  await expect(page).toHaveURL(/\/register\/documents$/);
  await expect(page.getByRole('region', { name: 'Drug licence' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'FSSAI licence' })).toHaveCount(0);
  await page.getByLabel('GSTIN').fill('29abcde1234f1z5');
  await expect(page.getByLabel('PAN', { exact: true })).toHaveValue('ABCDE1234F');
  await page.getByLabel('Type of proof').click();
  await page.getByRole('option', { name: 'Rent agreement' }).click();
  await page.getByLabel('Licence number').fill('KA-TEST-000123');
  await page.getByLabel('Valid until').fill('2031-03-31');
  for (const name of ['GST certificate', 'PAN card', 'address proof']) {
    await choose(page, name, pdf(`${name}.pdf`));
    await expect(slot(page, name)).toContainText('✓ Uploaded');
  }
  await next(page);
  await expect(banner(page).first()).toContainText('1 file is missing. Add your drug licence');
  await choose(page, 'drug licence', pdf('drug.pdf'));
  await expect(banner(page)).toHaveCount(0);
  await next(page);

  await expect(page).toHaveURL(/\/register\/bank$/);
  await page.getByLabel('Account holder name').fill('Asha Pai');
  await page.getByLabel('Account number', { exact: true }).fill('000012344321');
  await page.getByLabel('Type the account number again').fill('000012344');
  await page.getByLabel('IFSC').fill('test0000000');
  await choose(page, 'bank proof', pdf('cheque.pdf'));
  await expect(slot(page, 'bank proof')).toContainText('✓ Uploaded');
  await next(page);
  await expect(page.getByText("The two numbers don't match")).toBeVisible();
  await page.getByLabel('Type the account number again').fill('000012344321');
  await next(page);

  // Step 5: Edit comes straight back here.
  await expect(page).toHaveURL(/\/register\/review$/);
  await expect(page.getByText('••••••••4321')).toBeVisible();
  await page.getByRole('link', { name: 'Edit Owner' }).click();
  await page.getByLabel('Full name').fill('Asha R Pai');
  await next(page);
  await expect(page).toHaveURL(/\/register\/review$/);
  await expect(page.getByText('Asha R Pai')).toBeVisible();
  await page.getByRole('button', { name: 'Submit application' }).click();
  await expect(page.getByText('Tick this to submit')).toHaveCount(2);
  await page.getByRole('checkbox', { name: /These details and files are true/ }).click();
  await page.getByRole('checkbox', { name: /I agree to the vendor terms/ }).click();
  await page.getByRole('button', { name: 'Submit application' }).click();

  await expect(page).toHaveURL(/\/application$/);
  await expect(page.getByRole('heading', { name: 'We got your application' })).toBeVisible();
  // Nothing can be changed any more.
  await page.goto('/register/business');
  await expect(page).toHaveURL(/\/application$/);
});

test('leaving and coming back goes on at the last saved step', async ({ page, context }) => {
  const mobile = `8${String(Date.now()).slice(-9)}`;
  await confirmNumber(page, mobile);
  await page.getByLabel('Shop name').fill('Half Done Stores');
  // Not complete, and still kept.
  await page.getByRole('button', { name: 'Save and exit' }).click();
  await expect(page).toHaveURL(/\/register\?reason=saved$/);
  await expect(page.getByText('Your application is saved.')).toBeVisible();
  expect((await context.cookies()).some((c) => c.name === 'qc_vnd_app')).toBe(false);

  await confirmNumber(page, mobile);
  await expect(page.getByText('Your application for Half Done Stores is saved.')).toBeVisible();
  await expect(page.getByText('Step 1, Business')).toBeVisible();
  await page.getByRole('link', { name: 'Continue' }).click();
  await expect(page.getByLabel('Shop name')).toHaveValue('Half Done Stores');

  // Another applicant whose first two steps are done.
  await leave(page, 'Save and exit');
  await confirmNumber(page, DRAFT);
  await expect(page.getByRole('heading', { name: 'Welcome back, Lakshmi' })).toBeVisible();
  await expect(page.getByText('Step 3, Documents')).toBeVisible();
  await page.getByRole('link', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/register\/documents$/);
  // Later steps can't be skipped to; a reload stays on the step.
  await page.goto('/register/review');
  await expect(page).toHaveURL(/\/register\/documents$/);
  // Back keeps what was typed.
  await page.getByLabel('GSTIN').fill('29ABCDE1234F1Z5');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/\/register\/owner$/);
  await next(page);
  await expect(page.getByLabel('GSTIN')).toHaveValue('29ABCDE1234F1Z5');
});

test('uploads: wrong type, too large, password, broken connection, replace', async ({ page }) => {
  await confirmNumber(page, '9800000107', '/register/documents');
  await expect(page).toHaveURL(/\/register\/documents$/);
  const gst = slot(page, 'GST certificate');
  await expect(gst).toContainText('✓ Uploaded');

  await choose(page, 'GST certificate', { ...pdf('gst.docx'), mimeType: 'application/msword' });
  await expect(gst).toContainText("Word files don't work here. Send a PDF, JPG or PNG.");
  await choose(page, 'GST certificate', pdf('big.pdf', Buffer.alloc(8_800_000)));
  await expect(gst).toContainText('This file is 8.4 MB. The limit is 5 MB.');
  // The server looks inside the file.
  await choose(page, 'GST certificate', pdf('renamed.pdf', Buffer.from('not a pdf')));
  await expect(gst).toContainText('This is not a PDF, JPG or PNG file.');
  await choose(page, 'GST certificate', pdf('locked.pdf', Buffer.from('%PDF-1.4 /Encrypt')));
  await expect(gst).toContainText('This PDF has a password');
  await expect(gst).toContainText('gst-certificate.pdf is still saved');

  await page.route('**/api/registration/files?*', (route) => route.abort());
  await choose(page, 'GST certificate', pdf('new-gst.pdf'));
  await expect(gst).toContainText('The upload stopped. Check your internet and try again.');
  await page.unroute('**/api/registration/files?*');
  // The storage is down: not the vendor's internet.
  await page.route('**/api/registration/files?*', (route) =>
    route.fulfill({
      status: 502,
      contentType: 'application/problem+json',
      body: JSON.stringify({ code: 'UPLOAD_FAILED', detail: "We couldn't save the file." })
    })
  );
  await gst.getByRole('button', { name: 'Try again' }).click();
  await expect(gst).toContainText("We couldn't save the file.");
  await page.unroute('**/api/registration/files?*');
  await gst.getByRole('button', { name: 'Try again' }).click();
  await expect(gst).toContainText('new-gst.pdf');
  await expect(gst).toContainText('✓ Uploaded');

  // View opens the saved file, only with this session.
  const href = await gst.getByRole('link', { name: 'View GST certificate' }).getAttribute('href');
  const file = await page.request.get(href ?? '');
  expect(file.headers()['content-type']).toBe('application/pdf');
});

test('changes requested: reasons, fix a file and a detail, send again', async ({ page }) => {
  await confirmNumber(page, CHANGES);
  await expect(page).toHaveURL(/\/application$/);
  await expect(page.getByRole('heading', { name: 'Please fix 2 things' })).toBeVisible();
  const fssai = page.getByRole('region', { name: 'FSSAI licence' });
  const bank = page.getByRole('region', { name: 'Bank proof' });
  await expect(fssai).toContainText('Details do not match. The licence shows your old shop');
  await expect(bank).toContainText('Unreadable. Account number is cut off in the photo.');
  await expect(page.getByLabel('Shop name')).toHaveCount(0);

  await choose(page, 'FSSAI licence', pdf('fssai-new.pdf'));
  await expect(fssai).toContainText('✓ New file');
  await expect(fssai).toContainText('Ready');
  await expect(page.getByText('1 left to fix')).toBeVisible();
  await page.getByRole('button', { name: 'Send again' }).click();
  await expect(bank).toContainText('Add a clearer file or correct a detail');

  await page.getByLabel('IFSC').fill('TEST0000001');
  await expect(page.getByText('All fixed. Check once, then send.')).toBeVisible();
  await page.getByRole('button', { name: 'Send again' }).click();
  await expect(
    page.getByRole('heading', { name: 'Thanks, we are checking your changes' })
  ).toBeVisible();
  await expect(page.getByText('Sent again').first()).toBeVisible();
  await expect(page.getByText('TEST0000001')).toBeVisible();
});

test('changes requested on a typed detail', async ({ page }) => {
  await confirmNumber(page, TYPED_CHANGE);
  await expect(page.getByRole('heading', { name: 'Please fix 1 thing' })).toBeVisible();
  await page.getByRole('button', { name: 'Send again' }).click();
  await expect(page.getByText('Correct this to send it again')).toBeVisible();
  await page.getByLabel('Building and street').fill('Shop 4, 18, 4th Cross');
  await page.getByRole('button', { name: 'Send again' }).click();
  await expect(page.getByText('Shop 4, 18, 4th Cross, Jayanagar')).toBeVisible();
});

test('status pages: submitted, approved, rejected and a new application', async ({ page }) => {
  await confirmNumber(page, SUBMITTED);
  await expect(page.getByRole('heading', { name: 'We got your application' })).toBeVisible();
  await expect(page.getByText('We check your documents')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit Business' })).toHaveCount(0);
  await leave(page);

  await confirmNumber(page, APPROVED);
  await expect(page.getByRole('heading', { name: 'You are approved, Lakshmi' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
  await leave(page);

  await confirmNumber(page, REJECTED);
  await expect(page.getByText('Reason: Fake or altered document.')).toBeVisible();
  await page.getByRole('button', { name: 'Start a new application' }).click();
  // Details are copied, the files are not.
  await expect(page).toHaveURL(/\/register\/documents$/);
  await expect(page.getByLabel('GSTIN')).toHaveValue('29ABCDE1234F1Z5');
  await expect(page.getByText('✓ Uploaded')).toHaveCount(0);
});

test('a number with a vendor login is told to sign in, after the right code', async ({ page }) => {
  await confirmNumber(page, OWNER);
  await expect(
    page.getByRole('heading', { name: 'This number is already a vendor' })
  ).toBeVisible();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('an ended session asks for the number again and returns to the same step', async ({
  page,
  context
}) => {
  const mobile = `7${String(Date.now()).slice(-9)}`;
  await confirmNumber(page, mobile);
  await expect(page).toHaveURL(/\/register\/business$/);
  await page.getByLabel('Shop name').fill('Away Stores');
  await context.addCookies([
    { name: 'qc_vnd_app', value: 'gone', url: 'http://127.0.0.1:3300', httpOnly: true }
  ]);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Please confirm your number again' })
  ).toBeVisible();
  await page.getByLabel('Your mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('One-time code').fill(CODE);
  await expect(page).toHaveURL(/\/register\/business$/);
});

test('a failed save keeps everything on the page', async ({ page }) => {
  await confirmNumber(page, `9${String(Date.now()).slice(-9)}`);
  await page.getByLabel('Shop name').fill('Offline Stores');
  await page.route('**/partners/application/business', (route) => route.abort());
  await page.getByRole('button', { name: 'Save and exit' }).click();
  await expect(banner(page)).toContainText("Couldn't save. Check your internet and try again.");
  await expect(page.getByLabel('Shop name')).toHaveValue('Offline Stores');
});

test('registration works on a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await confirmNumber(page, '9800000107');
  await expect(page.getByRole('heading', { name: /^Welcome back/ })).toBeVisible();
  await page.goto('/register/documents');
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  for (const path of ['/register/documents', '/register/business', '/register/review']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(extra, path).toBe(0);
  }
});
