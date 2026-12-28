import { getModule } from '@/config/modules';
import { PRODUCTS_PATH } from '@/features/listings/shared/lib/paths';

export const PRICES_PATH = getModule('prices').href;
/** Everything that still needs a price. */
export const NO_PRICE_PATH = `${PRICES_PATH}?status=no_price`;

const withQuery = (path: string, query: Record<string, string | null>) =>
  `${path}?${new URLSearchParams(Object.entries(query).filter((entry): entry is [string, string] => entry[1] !== null))}`;

/** The prices page with only this product. */
export const pricePath = (listing: { id: string; location_id: string | null }) =>
  withQuery(PRICES_PATH, { listing: listing.id, location: listing.location_id });

/** The same product in Products. */
export const productPath = (price: { product: string; location_id: string | null }) =>
  withQuery(PRODUCTS_PATH, { q: price.product, location: price.location_id });
