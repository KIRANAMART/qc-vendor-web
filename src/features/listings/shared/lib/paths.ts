import { getModule } from '@/config/modules';

export const PRODUCTS_PATH = getModule('products').href;
export const CATALOG_PATH = `${PRODUCTS_PATH}/catalog`;
export const REQUESTS_PATH = `${PRODUCTS_PATH}/requests`;
export const NEW_REQUEST_PATH = `${REQUESTS_PATH}/new`;

/** The catalog with the add panel of this product open. */
export const addPath = (productId: string) =>
  `${CATALOG_PATH}?add=${encodeURIComponent(productId)}`;

/** By number (NP-000224), so the address can be read out to partner support. */
export const requestPath = (number: string) => `${REQUESTS_PATH}/${encodeURIComponent(number)}`;
export const sendAgainPath = (number: string) => `${requestPath(number)}/again`;

/** The request form, past the check: what was searched becomes the barcode or the name. */
export function requestFormPath(search: string): string {
  const text = search.trim();
  const query = new URLSearchParams(/^\d{8,14}$/.test(text) ? { barcode: text } : { name: text });
  return `${NEW_REQUEST_PATH}?${query}`;
}
