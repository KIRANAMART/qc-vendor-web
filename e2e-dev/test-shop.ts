// A made-up shop for the registration test (KAN-324): details, files and the city it applies in.
import { runTinker } from './dev-env';

/** Coming soon and at sea, so no customer can order there. The admin web's dev test (KAN-322) uses it too. */
export const TEST_CITY = 'Test City Vendors';
const TEST_CITY_CODE = 'ZZV';

/** Makes the test city if it is not there yet (cities are never deleted). */
export function ensureTestCity(): void {
  runTinker(
    `App\\Modules\\Stores\\Domain\\Models\\City::query()->firstOrCreate(["code" => "${TEST_CITY_CODE}"], ` +
      `["name" => "${TEST_CITY}", "state" => "Lakshadweep", "latitude" => 10.2, "longitude" => 71.6]);`
  );
}

const pick = (from: string, length: number) =>
  Array.from({ length }, () => from[Math.floor(Math.random() * from.length)]).join('');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';

/** New for every run: a GSTIN, a PAN and a shop name can be used only once. */
export function newTestShop() {
  const tag = pick(LETTERS, 5);
  const pan = `${pick(LETTERS, 5)}${pick(DIGITS, 4)}${pick(LETTERS, 1)}`;
  return {
    shopName: `Test Vendor ${tag}`,
    legalName: `Test Vendor ${tag} Traders`,
    owner: `Test Owner ${tag}`,
    pan,
    // 31 = Lakshadweep, the state of the test city.
    gstin: `31${pan}1Z5`,
    fssai: `1${pick(DIGITS, 13)}`,
    account: `9${pick(DIGITS, 11)}`,
    ifsc: 'HDFC0001234'
  };
}

export interface TestFile {
  name: string;
  mimeType: 'application/pdf' | 'image/png';
  buffer: Buffer;
}

/** A small PDF. `text` is in the file, so a test can tell two files apart. */
export const pdfFile = (name: string, text = name): TestFile => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(
    `%PDF-1.4\n% ${text}\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`
  )
});

/** Fills a PDF up to `bytes`, to test a scan close to the 5 MB limit. */
export function largePdf(name: string, bytes: number): TestFile {
  const { buffer, ...file } = pdfFile(name);
  return { ...file, buffer: Buffer.concat([buffer, Buffer.alloc(bytes - buffer.length, ' ')]) };
}

export const pngFile = (name: string): TestFile => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  )
});

/** A web page renamed to .pdf: the browser believes the name, the backend looks inside. */
export const fakePdf = (name: string): TestFile => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from('<html><body>not a pdf</body></html>')
});
