// The form for a product we don't have (KAN-383), filled in like a vendor does.
import { expect, type Page } from '@playwright/test';
import type { Photo } from './photos';

export const FRONT = 'Front of the pack';
export const BACK = 'Back with the label';

export async function pickPhoto(page: Page, title: string, photo: Photo) {
  await page.locator(`input[data-photo="${title}"]`).setInputFiles(photo);
}
export const uploaded = (page: Page) => page.getByText('Uploaded', { exact: true });

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/** "Do you have it?" first, then on to the form. */
export async function checkFirst(page: Page, name: string) {
  await page.goto('/products/requests/new');
  await page.getByLabel('Barcode or product name').fill(name);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('link', { name: /continue/i }).click();
  await expect(page.getByLabel('Product name')).toHaveValue(name);
}

/** A packed snack without a brand, one size. Photos and locations are left to the test. */
export async function fillForm(page: Page, { size, mrp }: { size: string; mrp: string }) {
  await page.getByRole('checkbox', { name: 'It has no brand' }).click();
  await page.getByRole('combobox', { name: 'Category' }).fill('namkeen');
  await page.getByRole('option', { name: /Namkeen/ }).click();
  await page.getByLabel('Size', { exact: true }).fill(size);
  await choose(page, 'Unit', 'g');
  await page.getByLabel('MRP', { exact: true }).fill(mrp);
  await choose(page, 'Food type', 'Veg');
  await choose(page, 'Storage', 'Room temperature');
  await page.getByLabel('Shelf life in days').fill('180');
  await page
    .getByLabel('Name and address of the maker (optional)')
    .fill('Test Snacks, 2 Test Road, Kavaratti 682555');
  await page.getByLabel('Ingredients (optional)').fill('Gram flour, oil, salt.');
  await page.getByLabel('Customer care of the maker (optional)').fill('care@example.test');
  await page.getByLabel('FSSAI licence of the maker (optional)').fill('10012345678901');
}

/** Sends the form and returns the number of the new request. */
export async function sendForm(page: Page, button = 'Send request'): Promise<string> {
  await page.getByRole('button', { name: button }).click();
  await expect(page.getByText('Thank you, we have your request.')).toBeVisible();
  return /NP-\d+$/.exec(new URL(page.url()).pathname)![0];
}
