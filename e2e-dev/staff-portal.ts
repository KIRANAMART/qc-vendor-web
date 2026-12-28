// The admin web, where our staff decide on product requests (KAN-383). Its own screens are tested in
// qc-admin-web e2e-dev/product-requests.spec.ts; here only what a vendor waits for.
import { expect, type Browser, type Page } from '@playwright/test';

const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'https://admin.130-210-93-66.sslip.io';
const QUEUE = '/dashboard/catalog/approvals';
/** Made once and kept: products on sale use it. Chapter 99 has no goods, so it is not a real HSN code. */
const TAX = { name: 'Request Test Tax', hsn_code: '99990382', gst_rate: 5, note: null };

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See e2e-dev/README.md.`);
  return value;
}

export class StaffPortal {
  private constructor(readonly page: Page) {}

  /** One super admin session for the whole file: the backend allows 5 sign-ins a minute. */
  static async signIn(browser: Browser): Promise<StaffPortal> {
    const [identifier, password] = [
      required('E2E_STAFF_IDENTIFIER'),
      required('E2E_STAFF_PASSWORD')
    ];
    const page = await (await browser.newContext({ baseURL: ADMIN_URL })).newPage();
    await page.goto('/login');
    await page.getByLabel('Email or mobile number').fill(identifier);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard\/overview$/);
    const portal = new StaffPortal(page);
    await portal.ensureTaxClass();
    return portal;
  }

  close = () => this.page.context().close();

  /** Same-origin call through the admin web's own proxy. */
  private call(method: string, path: string, body?: unknown) {
    return this.page.evaluate(
      async ({ method, path, body }) => {
        const answer = await fetch(`/api/backend/admin/v1/catalog${path}`, {
          method,
          headers: body === undefined ? undefined : { 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body)
        });
        return { status: answer.status, body: await answer.json() };
      },
      { method, path, body }
    );
  }

  private async ensureTaxClass() {
    const search = encodeURIComponent(TAX.name);
    const { body } = await this.call('GET', `/tax-classes?search=${search}&per_page=100`);
    if ((body.data as { name: string }[]).some(({ name }) => name === TAX.name)) return;
    const made = await this.call('POST', '/tax-classes', TAX);
    expect(made.status, JSON.stringify(made.body)).toBe(201);
  }

  /** The row of the approval queue for this product name; opens the request. */
  async openFromQueue(name: string, shopName: string, number: string) {
    await this.page.goto(`${QUEUE}?q=${encodeURIComponent(name)}`);
    const row = this.page.getByRole('table', { name: 'Product requests' }).getByRole('row').nth(1);
    await expect(row).toContainText(name);
    await expect(row).toContainText(shopName);
    await row.getByRole('link', { name, exact: true }).click();
    await expect(this.page).toHaveURL(new RegExp(`${QUEUE}/${number}$`));
  }

  open = (number: string) => this.page.goto(`${QUEUE}/${number}`);

  async approveAsNew(name: string) {
    await this.page.getByRole('link', { name: 'Approve as new' }).first().click();
    await this.page.getByLabel(/^Tax class/).click();
    await this.page.getByPlaceholder('Search name or HSN code').fill(TAX.hsn_code);
    await this.page.getByRole('option', { name: new RegExp(TAX.name) }).click();
    await this.page.getByRole('button', { name: 'Approve and create product' }).click();
    await expect(this.page.getByText(`${name} approved`)).toBeVisible();
  }

  /** Every size of the request becomes a new size of the product our staff see next to it. */
  async addToExisting(product: string) {
    await expect(this.page.getByRole('table', { name: 'Compare' })).toContainText(product);
    await this.page.getByRole('button', { name: 'Add to existing product' }).first().click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name: 'Add as a new size' }).click();
    await dialog.getByRole('button', { name: 'Add to this product' }).click();
    await expect(this.page.getByText(new RegExp(`was added to ${product}`))).toBeVisible();
  }

  async reject(reason: string, message: string) {
    await this.page.getByRole('button', { name: 'Reject' }).first().click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('combobox', { name: /^Reason/ }).click();
    await this.page.getByRole('option', { name: reason }).click();
    await dialog.getByLabel(/^Message to vendor/).fill(message);
    await dialog.getByRole('button', { name: 'Reject request' }).click();
    await expect(this.page.getByText(/^Rejected by /)).toBeVisible();
    await expect(this.page.getByRole('main')).toContainText(message);
  }

  /** Our staff look at the photo of the printed MRP and approve the new one (KAN-449). */
  async approveMrp(shopName: string, size: string, mrp: string) {
    await this.page.goto('/dashboard/pricing/mrp-requests');
    const row = this.page
      .getByRole('table', { name: 'MRP requests' })
      .getByRole('row')
      .filter({ hasText: shopName });
    await row.getByRole('button', { name: `Check ${size}` }).click();
    const panel = this.page.getByRole('dialog', { name: 'Check new MRP' });
    // The photo comes from the private bucket.
    await expect
      .poll(() =>
        panel
          .getByRole('img', { name: `Pack of ${size}` })
          .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)
      )
      .toBe(true);
    await panel.getByRole('checkbox', { name: `I read ${mrp} on the photo` }).click();
    await panel.getByRole('button', { name: `Approve ${mrp}` }).click();
    await expect(this.page.getByText(`The MRP of ${size} is ${mrp}`)).toBeVisible();
  }

  /** Takes every product with this name off sale. A product that was on sale can't be deleted. */
  async hideProducts(name: string) {
    const { body } = await this.call('GET', `/products?search=${encodeURIComponent(name)}`);
    for (const { id, status } of body.data as { id: string; status: string }[]) {
      if (status !== 'active') continue;
      const { version } = (await this.call('GET', `/products/${id}`)).body.data;
      const hidden = await this.call('POST', `/products/${id}/hide`, { version });
      expect(hidden.status, JSON.stringify(hidden.body)).toBe(200);
    }
  }
}
