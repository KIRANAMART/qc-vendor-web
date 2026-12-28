// In-memory /vendor/v1/pricing for AUTH_MODE=mock (KAN-445): same paths, rules and codes as qc-backend
// KAN-441 (docs/pricing.md). Prices live in the listings of mock-catalog-store.ts.
import type { components } from '@kiranamart/api-vendor';
import type { MockVendorUser } from '@/lib/auth/adapters/mock-store';
import { LOOSE_CATEGORIES, mockCatalogState } from './mock-catalog-store';
import {
  ids,
  imageOf,
  isIn,
  rowsOf,
  send,
  sendPage,
  shopOf,
  type CatalogCall,
  type CatalogFail,
  type CatalogShop,
  type Row
} from './mock-catalog';
import { mockPricingState, type MockMrpRequest, type MockPriceInfo } from './mock-pricing-store';
import { problem } from './problem';

type Schemas = components['schemas'];
type Problem = [code: string, message: string];

/** What KiranaMart allows vendors at most, when the brand is not stricter. */
const MAX_DISCOUNT = 60;
const MAX_PRICES = 100;

const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

export function mockPricing(call: CatalogCall): Response {
  const { method, path, permissions, requestId, user } = call;
  const fail: CatalogFail = (status, code, detail, extra) =>
    problem(status, code, detail, { requestId, ...extra });
  const shop = shopOf(user);
  if (!shop) return fail(404, 'NOT_FOUND', 'Not found.');
  if (!permissions.includes(method === 'GET' ? 'prices.view' : 'prices.manage')) {
    return fail(403, 'FORBIDDEN', 'You do not have permission to do this.');
  }
  const route = `${method} ${path.map((part, i) => (i === 1 && part !== 'copy' ? '*' : part)).join('/')}`;
  const rows = rowsOf(shop);
  if (route === 'GET prices') return list(call, shop, rows);
  if (route === 'POST prices') return save(call, rows, fail);
  if (route === 'POST prices/copy') return copy(call, rows);
  if (route === 'GET prices/*/history') {
    const row = rows.find(({ listing }) => listing.id === path[1]);
    return row ? history(row, requestId) : fail(404, 'NOT_FOUND', 'Not found.');
  }
  if (route === 'GET mrp-requests') {
    const own = mockPricingState().requests.filter(({ vendorId }) => vendorId === shop.id);
    return sendPage(own.toReversed(), call, toRequest);
  }
  if (route === 'POST mrp-requests') return askMrp(call, shop, rows, fail);
  return fail(404, 'NOT_FOUND', 'Not found.');
}

const SEEDED_BY = 'Ramesh Sharma';

/** Seeded prices have one line: they were set when the product was added. */
function infoOf({ listing, size }: Row): MockPriceInfo | null {
  if (listing.price_paise === null) return null;
  const { info } = mockPricingState();
  const known = info.get(listing.id);
  if (known) return known;
  const first: MockPriceInfo = {
    version: 1,
    changed_at: listing.added_at,
    changed_by_name: SEEDED_BY,
    history: [
      {
        id: `pc_${listing.id}`,
        changed_at: listing.added_at,
        changed_by_name: SEEDED_BY,
        source: 'vendor',
        mrp_paise: size.mrp_paise,
        old_price_paise: null,
        new_price_paise: listing.price_paise
      }
    ]
  };
  info.set(listing.id, first);
  return first;
}

const isLoose = ({ product }: Row) => LOOSE_CATEGORIES.has(product.category_id);
const isMrpOnly = ({ product }: Row) => product.brand?.price_rule === 'mrp_only';

function limitOf({ product, size }: Row): { percent: number; lowest: number; who: string } {
  const brand = product.brand?.max_discount_percent ?? null;
  const byBrand = brand !== null && brand <= MAX_DISCOUNT;
  const percent = byBrand ? brand : MAX_DISCOUNT;
  return {
    percent,
    lowest: Math.ceil((size.mrp_paise * (100 - percent)) / 100),
    who: byBrand ? product.brand!.name : 'KiranaMart'
  };
}

const toRequest = ({ vendorId: _, ...request }: MockMrpRequest) => request;

function toPrice(row: Row, shop: CatalogShop): Schemas['VendorPriceResource'] {
  const { listing, product, size } = row;
  const info = infoOf(row);
  const sizes = imageOf(product)?.sizes;
  const request = mockPricingState().requests.findLast(
    ({ vendorId, pack_size_id }) => vendorId === shop.id && pack_size_id === size.id
  );
  const price = listing.price_paise;
  return {
    listing_id: listing.id,
    location_id: listing.locationId,
    product_id: product.id,
    product: product.name,
    brand: product.brand?.name ?? null,
    label: size.label,
    detail: size.detail,
    image: sizes ? { thumb: sizes.thumb, card: sizes.card, full: sizes.full } : null,
    loose: isLoose(row),
    mrp_paise: size.mrp_paise,
    price_paise: price,
    percent_off:
      price === null ? null : Math.floor(((size.mrp_paise - price) * 100) / size.mrp_paise),
    mrp_only: isMrpOnly(row),
    lowest_price_paise: isMrpOnly(row) ? size.mrp_paise : limitOf(row).lowest,
    mrp_went_up: false,
    changed_at: info?.changed_at ?? null,
    changed_by_name: info?.changed_by_name ?? null,
    version: info?.version ?? 0,
    mrp_request: request ? toRequest(request) : null
  };
}

function list(call: CatalogCall, shop: CatalogShop, rows: Row[]): Response {
  const { query } = call;
  const location = query.get('location_id');
  const listing = query.get('listing_id');
  const category = query.get('category_id');
  const search = (query.get('search') ?? '').trim().toLowerCase();
  const found = rows.filter(
    ({ listing: one, product, size }) =>
      (!location || one.locationId === location) &&
      (!listing || one.id === listing) &&
      (!category || isIn(product.category_id, category)) &&
      (!search ||
        size.barcode?.startsWith(search) ||
        `${product.brand?.name ?? ''} ${product.name} ${size.label} ${size.detail ?? ''}`
          .toLowerCase()
          .includes(search))
  );
  const missing = found.filter(({ listing: one }) => one.price_paise === null);
  return sendPage(
    query.get('status') === 'no_price' ? missing : found,
    call,
    (row) => toPrice(row, shop),
    { status_counts: { all: found.length, no_price: missing.length } }
  );
}

function check(row: Row, paise: number, confirmed: boolean): Problem | null {
  const { listing, product, size } = row;
  const mrp = size.mrp_paise;
  if (paise > mrp) {
    return ['PRICE_ABOVE_MRP', `More than the MRP of ${rupees(mrp)}. Nobody may sell above MRP.`];
  }
  if (isMrpOnly(row) && paise !== mrp) {
    return ['PRICE_MRP_ONLY', `${product.brand!.name} is sold at MRP only, ${rupees(mrp)}.`];
  }
  const { lowest, percent, who } = limitOf(row);
  if (paise < lowest) {
    const text = `${who} allows at most ${percent}% off. The lowest price is ${rupees(lowest)}.`;
    return ['PRICE_BELOW_LIMIT', text];
  }
  const old = listing.price_paise;
  if (!confirmed && old !== null && Math.abs(paise - old) * 2 > old) {
    return ['PRICE_NEEDS_CONFIRMATION', `The price moves by more than half to ${rupees(paise)}.`];
  }
  return null;
}

function write(row: Row, paise: number, user: MockVendorUser): void {
  const { listing, size } = row;
  const old = listing.price_paise;
  if (old === paise) return;
  const before = infoOf(row);
  const now = new Date().toISOString();
  const state = mockPricingState();
  const change = {
    id: `pc_${state.nextId++}`,
    changed_at: now,
    changed_by_name: user.name,
    source: 'vendor' as const,
    mrp_paise: size.mrp_paise,
    old_price_paise: old,
    new_price_paise: paise
  };
  listing.price_paise = paise;
  state.info.set(listing.id, {
    version: (before?.version ?? 0) + 1,
    changed_at: now,
    changed_by_name: user.name,
    history: [change, ...(before?.history ?? [])]
  });
}

/** Always 200: each price is saved or refused on its own. */
function saveAll(
  wanted: { row: Row | undefined; id: string; paise: number; version?: number | null }[],
  { body, user, requestId }: CatalogCall
): Response {
  const done: string[] = [];
  const failed: Schemas['ChangedListingPricesResource']['failed'] = [];
  for (const { row, id, paise, version } of wanted) {
    const refuse = ([code, message]: Problem) => failed.push({ listing_id: id, code, message });
    if (!row) {
      refuse(['LISTING_NOT_FOUND', 'You do not sell this product any more. Reload the page.']);
      continue;
    }
    const info = infoOf(row);
    if (version !== undefined && version !== null && version !== (info?.version ?? 0)) {
      const who = info?.changed_by_name ?? 'Someone else';
      const text = `${who} changed this price a moment ago. Nothing was saved. Load the new price and try again.`;
      refuse(['PRICE_VERSION_CONFLICT', text]);
      continue;
    }
    const wrong = check(row, paise, body.confirm_unusual === true);
    if (wrong) {
      refuse(wrong);
      continue;
    }
    write(row, paise, user);
    done.push(id);
  }
  return send({ done, failed }, requestId);
}

function save(call: CatalogCall, rows: Row[], fail: CatalogFail): Response {
  const { prices } = call.body as unknown as Schemas['SaveVendorPricesRequest'];
  if (!Array.isArray(prices) || prices.length === 0 || prices.length > MAX_PRICES) {
    const errors = [{ field: 'prices', message: 'Save up to 100 prices at once.' }];
    return fail(400, 'VALIDATION_FAILED', errors[0].message, { errors });
  }
  const wrong = prices.findIndex(
    ({ price_paise }) => !Number.isInteger(price_paise) || price_paise <= 0
  );
  if (wrong >= 0) {
    const message = 'Enter an amount above 0, like 36.00.';
    return fail(400, 'VALIDATION_FAILED', message, {
      errors: [{ field: `prices.${wrong}.price_paise`, message }]
    });
  }
  return saveAll(
    prices.map(({ listing_id, price_paise, version }) => ({
      id: listing_id,
      row: rows.find(({ listing }) => listing.id === listing_id),
      paise: price_paise,
      version
    })),
    call
  );
}

function copy(call: CatalogCall, rows: Row[]): Response {
  const places = ids(call.body.location_ids);
  const from = rows.filter(({ listing }) => ids(call.body.listing_ids).includes(listing.id));
  return saveAll(
    from.flatMap(({ listing: { price_paise: paise, locationId }, size }) =>
      rows
        .filter(
          ({ listing, size: other }) =>
            paise !== null &&
            other === size &&
            listing.locationId !== locationId &&
            places.includes(listing.locationId ?? '')
        )
        .map((row) => ({ id: row.listing.id, row, paise: paise! }))
    ),
    call
  );
}

function history(row: Row, requestId: string): Response {
  const changes = infoOf(row)?.history ?? [];
  const prices = changes.map(({ new_price_paise }) => new_price_paise);
  return send(changes, requestId, 200, {
    lowest_30_days_paise: prices.length > 0 ? Math.min(...prices) : null,
    next_cursor: null,
    prev_cursor: null,
    path: null,
    per_page: 20
  });
}

function askMrp(call: CatalogCall, shop: CatalogShop, rows: Row[], fail: CatalogFail): Response {
  const { body, user, requestId } = call;
  const row = rows.find(({ listing }) => listing.id === body.listing_id);
  if (!row) return fail(404, 'NOT_FOUND', 'Not found.');
  if (isLoose(row)) {
    const text =
      'Loose items have no printed MRP. Call partner support to change the highest price.';
    return fail(409, 'MRP_NOT_PRINTED', text);
  }
  const mrp = Number(body.mrp_paise);
  const old = row.size.mrp_paise;
  if (mrp <= old) {
    const text = `Must be more than ${rupees(old)}, the MRP in our catalog. For a lower MRP, call partner support.`;
    return fail(409, 'MRP_NOT_HIGHER', text, { extensions: { mrp_paise: old } });
  }
  const state = mockPricingState();
  const waiting = state.requests.some(
    (one) =>
      one.vendorId === shop.id && one.pack_size_id === row.size.id && one.status === 'waiting'
  );
  if (waiting) {
    const text = 'You asked for a new MRP of this product already. We answer by SMS.';
    return fail(409, 'MRP_REQUEST_WAITING', text);
  }
  const { uploads } = mockCatalogState();
  const photo = uploads.get(String(body.upload_id));
  if (!photo?.ready || photo.vendorId !== shop.id) {
    const message = 'The photo is not there any more. Send it again.';
    return fail(400, 'VALIDATION_FAILED', message, { errors: [{ field: 'upload_id', message }] });
  }
  uploads.delete(String(body.upload_id));
  const number = state.nextId++;
  const request: MockMrpRequest = {
    id: `mr_${number}`,
    number: `MR-${String(number).padStart(6, '0')}`,
    vendorId: shop.id,
    pack_size_id: row.size.id,
    old_mrp_paise: old,
    mrp_paise: mrp,
    status: 'waiting',
    reject_reason: null,
    message: null,
    sent_at: new Date().toISOString(),
    sent_by_name: user.name,
    decided_at: null
  };
  state.requests.push(request);
  return send(toRequest(request), requestId, 201);
}
