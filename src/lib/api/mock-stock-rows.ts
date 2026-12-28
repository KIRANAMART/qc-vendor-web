// One listing with its numbers in the mock stock API (KAN-506), and the only place that changes them.
import type { components } from '@kiranamart/api-vendor';
import { imageOf, type Row } from './mock-catalog';
import { mockStockInfo, mockStockState, type MockMovement } from './mock-stock-store';

export type StockRow = components['schemas']['VendorStockResource'];

const STORES = [
  { id: 'st_indiranagar', name: 'Indiranagar' },
  { id: 'st_hsr', name: 'HSR Layout' }
];

export const reservedOf = ({ listing }: Row) =>
  mockStockInfo(listing).orders.reduce((sum, order) => sum + order.pieces, 0);

/** The mock gives sizes a SKU of their product number. */
export const skuOf = ({ product, size }: Row) =>
  `${product.number}-${product.sizes.indexOf(size) + 1}`;

export function toStock(row: Row, storeId?: string | null): StockRow {
  const { listing, product, size } = row;
  const info = mockStockInfo(listing);
  const dark = listing.locationId === null;
  const [whole, promised] = [listing.stock ?? 0, reservedOf(row)];
  const first = Math.ceil((whole * 2) / 3);
  const stores = dark
    ? STORES.map((store, i) => {
        const pieces = i === 0 ? first : whole - first;
        const inOrders = i === 0 ? promised : 0;
        return { ...store, on_hand: pieces, reserved: inOrders, to_sell: pieces - inOrders };
      })
        .filter((store) => store.on_hand > 0 && (!storeId || store.id === storeId))
        .toSorted((a, b) => a.name.localeCompare(b.name))
    : [];
  const onHand =
    dark && storeId && listing.stock !== null
      ? stores.reduce((sum, store) => sum + store.on_hand, 0)
      : listing.stock;
  const reserved = dark && storeId ? (stores[0]?.reserved ?? 0) : promised;
  const left = (onHand ?? 0) - reserved;
  const toSell = product.hidden || info.sold_out ? 0 : left;
  const status = (): StockRow['status'] => {
    if (product.hidden) return 'stopped';
    if (onHand === null) return 'not_counted';
    if (listing.paused) return 'paused';
    if (info.sold_out) return 'sold_out';
    if (toSell <= 0) return 'out';
    return info.low_at !== null && toSell <= info.low_at ? 'low' : 'in_stock';
  };
  const sizes = imageOf(product)?.sizes;
  return {
    listing_id: listing.id,
    location_id: listing.locationId,
    product_id: product.id,
    product: product.name,
    brand: product.brand?.name ?? null,
    label: size.label,
    detail: size.detail,
    image: sizes ? { thumb: sizes.thumb, card: sizes.card, full: sizes.full } : null,
    sku: skuOf(row),
    barcode: size.barcode,
    status: status(),
    stopped_because: product.hidden ? 'product' : null,
    paused: listing.paused !== null,
    has_price: listing.price_paise !== null,
    on_hand: onHand,
    reserved,
    to_sell: toSell,
    sold_out: info.sold_out,
    low_at: info.low_at,
    stores,
    changed_at: info.history[0]?.at ?? null
  };
}

export const isOut = ({ status }: StockRow) => status === 'out' || status === 'sold_out';
export const needsGoods = (row: StockRow) => row.status === 'low' || isOut(row);
export const withoutLevel = ({ low_at, status }: StockRow) =>
  low_at === null && status !== 'stopped';

/** The only place that changes a number: with its line in the history. */
export function writeStock(row: Row, onHand: number, by: string, more: Partial<MockMovement>) {
  const { listing } = row;
  const old = listing.stock ?? 0;
  listing.stock = onHand;
  if (onHand === old) return;
  mockStockInfo(listing).history.unshift({
    id: `mv_${mockStockState().nextId++}`,
    at: new Date().toISOString(),
    type: 'adjust',
    source: 'by_hand',
    pieces: onHand - old,
    on_hand_after: onHand,
    number: null,
    file_name: null,
    store_name: null,
    by_name: by,
    ...more
  });
}

export const belowReserved = (reserved: number) =>
  reserved === 1
    ? '1 is in an open order. Type 1 or more.'
    : `${reserved} are in open orders. Type ${reserved} or more.`;
