import { getModule } from '@/config/modules';
import { PRODUCTS_PATH } from '@/features/listings/shared/lib/paths';

export const STOCK_PATH = getModule('inventory').href;
export const LOW_STOCK_PATH = `${STOCK_PATH}/low-stock`;
export const STOCK_FILES_PATH = `${STOCK_PATH}/files`;
export const NEW_STOCK_FILE_PATH = `${STOCK_FILES_PATH}/new`;
/** Everything that still needs its first number. */
export const NOT_COUNTED_PATH = `${STOCK_PATH}?status=not_counted`;

const withQuery = (path: string, query: Record<string, string | null | undefined>) => {
  const given = Object.entries(query).filter((entry): entry is [string, string] => !!entry[1]);
  return given.length > 0 ? `${path}?${new URLSearchParams(given)}` : path;
};

/** The same page family at the same location. */
export const atLocation = (path: string, locationId: string | null | undefined) =>
  withQuery(path, { location: locationId });

/** The stock page with only this product. */
export const stockPath = (listing: { id: string; location_id: string | null }) =>
  withQuery(STOCK_PATH, { listing: listing.id, location: listing.location_id });

/** The same product in Products. */
export const productPath = (item: { product: string; location_id: string | null }) =>
  withQuery(PRODUCTS_PATH, { q: item.product, location: item.location_id });

/** By number (SF-000012), so the address can be read out to partner support. */
export const stockFilePath = (number: string) =>
  `${STOCK_FILES_PATH}/${encodeURIComponent(number)}`;
