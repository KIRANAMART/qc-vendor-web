// In-memory /vendor/v1/catalog for AUTH_MODE=mock (KAN-377): same paths, rules and problem+json codes
// as qc-backend KAN-371 (docs/vendor-listings.md). Data: mock-catalog-store.ts.
import type { components } from '@kiranamart/api-vendor';
import type { MockVendorUser } from '@/lib/auth/adapters/mock-store';
import {
  MOCK_CATEGORIES,
  MOCK_GROUPS,
  mockCatalogState,
  mockPicture,
  topOf,
  type Category,
  type MockListing,
  type MockProduct,
  type MockSize
} from './mock-catalog-store';
import { mockPartnersState, type MockVendor } from './mock-partners-store';
import { mockProductRequests } from './mock-product-requests';
import { isSoldOut } from './mock-stock-store';
import { problem } from './problem';

type Schemas = components['schemas'];
type Listing = Schemas['ListingResource'];
type CatalogProduct = Schemas['CatalogProductResource'];

export interface CatalogCall {
  method: string;
  /** After "catalog/". */
  path: string[];
  query: URLSearchParams;
  body: Record<string, unknown>;
  user: MockVendorUser;
  permissions: string[];
  requestId: string;
}

export type CatalogFail = (
  status: number,
  code: string,
  detail: string,
  extra?: { errors?: { field: string; message: string }[]; extensions?: Record<string, unknown> }
) => Response;

export interface CatalogShop {
  id: string;
  vendor: MockVendor;
  /** Listings without a location: the stock is in our dark stores. */
  dark: boolean;
  locationIds: string[];
}

export function shopOf(user: MockVendorUser): CatalogShop | null {
  const vendor = mockPartnersState().vendors.get(user.vendorId);
  if (!vendor) return null;
  return {
    id: user.vendorId,
    vendor,
    dark: vendor.profile.delivery_mode === 'dark_store_stock',
    locationIds: vendor.locations.map(({ id }) => id)
  };
}

export function mockCatalog(call: CatalogCall): Response {
  const { method, path, permissions, requestId, user } = call;
  const fail: CatalogFail = (status, code, detail, extra) =>
    problem(status, code, detail, { requestId, ...extra });
  const shop = shopOf(user);
  if (!shop) return fail(404, 'NOT_FOUND', 'Not found.');
  if (!permissions.includes(method === 'GET' ? 'listings.view' : 'listings.manage')) {
    return fail(403, 'FORBIDDEN', 'You do not have permission to do this.');
  }
  const [resource, id] = path;
  if (resource === 'listings') return listingCall(call, shop, fail);
  if (['product-requests', 'product-check', 'request-options'].includes(resource)) {
    return mockProductRequests(call, shop, fail);
  }
  if (method === 'GET' && resource === 'categories') {
    return send(
      MOCK_CATEGORIES.filter((category) => sells(shop, category.id)),
      requestId
    );
  }
  if (method === 'GET' && resource === 'brands') return brandList(call, shop);
  if (method === 'GET' && resource === 'products') {
    if (!id) return productList(call, shop);
    const product = onSale(shop).find((p) => p.id === id);
    return product
      ? send(toDetails(product, shop), requestId)
      : fail(404, 'NOT_FOUND', 'Not found.');
  }
  return fail(404, 'NOT_FOUND', 'Not found.');
}

const headers = (requestId: string) => ({
  'X-Request-Id': requestId,
  'Cache-Control': 'no-store'
});

export const send = (data: unknown, requestId: string, status = 200, meta?: object) =>
  Response.json({ data, ...(meta ? { meta } : {}) }, { status, headers: headers(requestId) });

/** One page with the numbers of a Laravel paginator. */
export function sendPage<Row>(
  rows: Row[],
  { query, requestId }: Pick<CatalogCall, 'query' | 'requestId'>,
  toData: (row: Row) => unknown,
  meta: object = {}
): Response {
  const perPage = Math.min(100, Math.max(1, Number(query.get('per_page')) || 20));
  const page = Math.max(1, Number(query.get('page')) || 1);
  const slice = rows.slice((page - 1) * perPage, page * perPage);
  const from = slice.length ? (page - 1) * perPage + 1 : null;
  return send(slice.map(toData), requestId, 200, {
    current_page: page,
    from,
    last_page: Math.max(1, Math.ceil(rows.length / perPage)),
    per_page: perPage,
    to: from === null ? null : from + slice.length - 1,
    total: rows.length,
    ...meta
  });
}

// ---- The shelf: what this vendor may sell

export function sells({ vendor }: CatalogShop, categoryId: string): boolean {
  const group = MOCK_GROUPS[topOf(categoryId).id];
  return group !== null && vendor.profile.sells.includes(group);
}

export const onSale = (shop: CatalogShop): MockProduct[] =>
  mockCatalogState()
    .products.filter((product) => !product.hidden && sells(shop, product.category_id))
    .toSorted((a, b) => a.name.localeCompare(b.name));

export function matches(product: MockProduct, search: string): boolean {
  const text = search.trim().toLowerCase();
  return (
    !text ||
    `${product.brand?.name ?? ''} ${product.name}`.toLowerCase().includes(text) ||
    product.sizes.some(({ barcode }) => barcode === text)
  );
}

export const isIn = (categoryId: string, wanted: string): boolean => {
  const category = MOCK_CATEGORIES.find(({ id }) => id === categoryId);
  if (!category) return false;
  return (
    category.id === wanted || (category.parent_id !== null && isIn(category.parent_id, wanted))
  );
};

function productList(call: CatalogCall, shop: CatalogShop): Response {
  const { query } = call;
  const search = query.get('search') ?? '';
  const category = query.get('category_id');
  const brand = query.get('brand_id');
  const show = query.get('show');
  const found = onSale(shop)
    .filter((product) => matches(product, search))
    .filter((product) => !category || isIn(product.category_id, category))
    .filter((product) => !brand || product.brand?.id === brand)
    .filter((product) => {
      if (show === 'not_added') return toProduct(product, shop).added === 'none';
      return show !== 'added' || toProduct(product, shop).added !== 'none';
    });
  const outside = found.length || !search.trim() ? [] : outsideGroups(shop, search);
  return sendPage(found, call, (product) => toProduct(product, shop), { outside_groups: outside });
}

/** Names of the groups that have it, when this vendor is not registered for them. */
export const outsideGroups = (shop: CatalogShop, search: string): string[] => [
  ...new Set(
    mockCatalogState()
      .products.filter((p) => !p.hidden && !sells(shop, p.category_id) && matches(p, search))
      .map((product) => topOf(product.category_id).name)
  )
];

function brandList(call: CatalogCall, shop: CatalogShop): Response {
  const search = (call.query.get('search') ?? '').trim().toLowerCase();
  const brands = new Map(onSale(shop).flatMap(({ brand }) => (brand ? [[brand.id, brand]] : [])));
  const found = [...brands.values()]
    .filter(({ name }) => name.toLowerCase().includes(search))
    .toSorted((a, b) => a.name.localeCompare(b.name));
  return sendPage(found, call, ({ id, name }) => ({ id, name }));
}

const TONES: Record<string, string> = {
  milk: '%23dfe9f5',
  produce: '%23dff0d8',
  snacks: '%23f3ead7'
};

export const imageOf = ({ id, name, category_id }: MockProduct): CatalogProduct['image'] => {
  const picture = mockPicture(name[0], TONES[topOf(category_id).id]);
  return {
    id: `img_${id}`,
    file_name: `${id}.jpg`,
    alt_text: name,
    status: 'ready',
    sizes: { thumb: picture, card: picture, full: picture }
  };
};

export const categoryOf = (id: string): Category =>
  MOCK_CATEGORIES.find((category) => category.id === id)!;

export function toProduct(product: MockProduct, shop: CatalogShop): CatalogProduct {
  const { listings } = mockCatalogState();
  const places = shop.dark ? 1 : shop.locationIds.length;
  const pack_sizes = product.sizes.map((size) => ({
    ...size,
    listings: listings
      .filter((l) => l.vendorId === shop.id && l.sizeId === size.id)
      .map((l) => ({ listing_id: l.id, location_id: l.locationId }))
  }));
  const count = pack_sizes.reduce((sum, size) => sum + size.listings.length, 0);
  return {
    id: product.id,
    number: product.number,
    name: product.name,
    brand: product.brand,
    category: { id: product.category_id, path: categoryOf(product.category_id).path },
    sold_as: product.sold_as,
    image: imageOf(product),
    added: count === 0 ? 'none' : count === pack_sizes.length * places ? 'all' : 'some',
    pack_sizes
  };
}

function toDetails(
  product: MockProduct,
  shop: CatalogShop
): Schemas['CatalogProductDetailsResource'] {
  const packed = product.sold_as === 'packed';
  return {
    product: toProduct(product, shop),
    description: `${product.name}${product.brand ? ` by ${product.brand.name}` : ''}, as sold on KiranaMart.`,
    attributes: product.attributes,
    label: {
      maker: packed ? `${product.brand?.name ?? 'Example'} Foods Ltd, Plot 4, Mill Road` : null,
      care: packed ? 'care@example.com' : null,
      importer: null,
      fssai: packed ? '10012000000017' : null,
      ingredients: packed ? product.name : null,
      nutrition: null
    },
    images: [imageOf(product)!]
  };
}

// ---- Listings

export type Row = { listing: MockListing; product: MockProduct; size: MockSize };

export function rowsOf(shop: CatalogShop): Row[] {
  const { listings, products } = mockCatalogState();
  return listings
    .filter((l) => l.vendorId === shop.id && (l.locationId === null) === shop.dark)
    .map((listing) => {
      const product = products.find(({ id }) => id === listing.productId)!;
      return { listing, product, size: product.sizes.find(({ id }) => id === listing.sizeId)! };
    })
    .toSorted(
      (a, b) =>
        a.product.name.localeCompare(b.product.name) ||
        a.product.sizes.indexOf(a.size) - b.product.sizes.indexOf(b.size)
    );
}

function statusOf({ listing, product }: Row): Schemas['ListingStatus'] {
  if (product.hidden) return 'stopped';
  if (listing.price_paise === null || listing.stock === null) return 'to_finish';
  return listing.paused ? 'paused' : 'live';
}

export function toListing(row: Row, rows: Row[], user: MockVendorUser): Listing {
  const { listing, product, size } = row;
  const status = statusOf(row);
  return {
    id: listing.id,
    product: {
      id: product.id,
      number: product.number,
      name: product.name,
      brand: product.brand?.name ?? null,
      image: imageOf(product)
    },
    pack_size: size,
    location_id: listing.locationId,
    status,
    stopped_because: status === 'stopped' ? 'product' : null,
    paused: listing.paused && {
      at: listing.paused.at,
      by_name: listing.paused.name,
      by_you: listing.paused.userId === user.id
    },
    price_paise: listing.price_paise,
    stock: isSoldOut(listing) ? 0 : listing.stock,
    out_of_stock: listing.stock === 0 || isSoldOut(listing),
    also_at: rows
      .filter((other) => other.size === size && other.listing !== listing)
      .map((other) => ({
        listing_id: other.listing.id,
        location_id: other.listing.locationId ?? ''
      })),
    added_at: listing.added_at
  };
}

/** Every listing of these pack sizes, for the page of a decided request. */
export const listingsOfSizes = (shop: CatalogShop, sizeIds: string[], user: MockVendorUser) => {
  const rows = rowsOf(shop);
  return rows.filter(({ size }) => sizeIds.includes(size.id)).map((r) => toListing(r, rows, user));
};

type Change = { row: Row; error?: [code: string, message: string, extensions?: object] };

function changeOne(row: Row, action: string, user: MockVendorUser): Change {
  const { listing, product } = row;
  if (action === 'pause') {
    listing.paused ??= { at: new Date().toISOString(), userId: user.id, name: user.name };
  } else if (action === 'resume') {
    if (product.hidden) {
      const text = 'We took this product off sale. It comes back by itself when we allow it again.';
      return { row, error: ['LISTING_STOPPED', text, { stopped_because: 'product' }] };
    }
    listing.paused = null;
  } else {
    const { open_orders } = listing;
    if (open_orders > 0) {
      const orders = open_orders === 1 ? '1 open order has' : `${open_orders} open orders have`;
      const text = `${orders} this product. Finish them first. You can pause it now, so no new orders come in.`;
      return { row, error: ['LISTING_HAS_OPEN_ORDERS', text, { open_orders }] };
    }
    const state = mockCatalogState();
    state.listings = state.listings.filter((other) => other !== listing);
  }
  return { row };
}

export const ids = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];

export function addListings(
  shop: CatalogShop,
  product: MockProduct,
  sizeIds: string[],
  at: string[]
) {
  const state = mockCatalogState();
  const places = shop.dark ? [null] : at;
  const added: MockListing[] = [];
  let alreadyThere = 0;
  for (const sizeId of sizeIds) {
    for (const locationId of places) {
      const exists = state.listings.some(
        (l) => l.vendorId === shop.id && l.sizeId === sizeId && l.locationId === locationId
      );
      if (exists) {
        alreadyThere++;
        continue;
      }
      const listing: MockListing = {
        id: `ls_${state.nextId++}`,
        vendorId: shop.id,
        productId: product.id,
        sizeId,
        locationId,
        // Sold at MRP only: the price is there from the start (KAN-441).
        price_paise:
          product.brand?.price_rule === 'mrp_only'
            ? product.sizes.find(({ id }) => id === sizeId)!.mrp_paise
            : null,
        stock: null,
        paused: null,
        open_orders: 0,
        added_at: new Date().toISOString()
      };
      state.listings.push(listing);
      added.push(listing);
    }
  }
  return { added, alreadyThere };
}

function listingCall(call: CatalogCall, shop: CatalogShop, fail: CatalogFail): Response {
  const { method, path, body, user, requestId } = call;
  const [, id, action] = path;
  const rows = rowsOf(shop);
  const one = (listingId: string) => rows.find(({ listing }) => listing.id === listingId);
  const gone = () => fail(404, 'NOT_FOUND', 'This product is not in your list any more.');

  if (!id && method === 'GET') return listingList(call, shop, rows);
  if (!id && method === 'POST') return add(call, shop, fail);

  if (id === 'copy' && method === 'POST') {
    if (shop.dark) {
      const text =
        'Your stock is in our dark stores, so your products have no location to copy to.';
      return fail(409, 'LISTING_WITHOUT_LOCATION', text);
    }
    const added: { listing_id: string; copied_from: string }[] = [];
    let alreadyThere = 0;
    for (const listingId of ids(body.listing_ids)) {
      const row = one(listingId);
      if (!row) continue;
      const result = addListings(shop, row.product, [row.size.id], ids(body.location_ids));
      alreadyThere += result.alreadyThere;
      added.push(...result.added.map((l) => ({ listing_id: l.id, copied_from: listingId })));
    }
    return send({ added, already_there: alreadyThere, failed: [] }, requestId);
  }
  if (['pause', 'resume', 'remove'].includes(id ?? '') && method === 'POST') {
    const done: string[] = [];
    const failed: { listing_id: string; code: string; message: string }[] = [];
    for (const listingId of ids(body.listing_ids)) {
      const row = one(listingId);
      const error: Change['error'] = row
        ? changeOne(row, id, user).error
        : ['NOT_FOUND', 'This product is not in your list any more.'];
      if (error) failed.push({ listing_id: listingId, code: error[0], message: error[1] });
      else done.push(listingId);
    }
    return send({ done, failed }, requestId);
  }

  const row = one(id);
  if (!row) return gone();
  if (method === 'GET') return send(toListing(row, rows, user), requestId);
  const change = method === 'DELETE' ? 'remove' : action;
  if (method === 'DELETE' || (method === 'POST' && ['pause', 'resume'].includes(action))) {
    const { error } = changeOne(row, change, user);
    if (error) {
      return fail(409, error[0], error[1], { extensions: { ...error[2] } });
    }
    return method === 'DELETE'
      ? new Response(null, { status: 204, headers: headers(requestId) })
      : send(toListing(row, rows, user), requestId);
  }
  return fail(404, 'NOT_FOUND', 'Not found.');
}

function listingList(call: CatalogCall, shop: CatalogShop, rows: Row[]): Response {
  const { query, user } = call;
  const location = query.get('location_id');
  const search = (query.get('search') ?? '').trim().toLowerCase();
  const category = query.get('category_id');
  const status = query.get('status');
  const here = rows.filter(({ listing }) => !location || listing.locationId === location);
  const found = here
    .filter(
      ({ product, size }) =>
        !search ||
        size.barcode === search ||
        `${product.name} ${product.brand?.name ?? ''} ${size.label} ${size.detail ?? ''}`
          .toLowerCase()
          .includes(search)
    )
    .filter(({ product }) => !category || isIn(product.category_id, category));
  const count = (wanted: string) => found.filter((row) => statusOf(row) === wanted).length;
  return sendPage(
    found.filter((row) => !status || statusOf(row) === status),
    call,
    (row) => toListing(row, rows, user),
    {
      status_counts: {
        all: found.length,
        live: count('live'),
        paused: count('paused'),
        to_finish: count('to_finish'),
        stopped: count('stopped')
      },
      waiting_requests: mockCatalogState().requests.filter(
        (r) => r.vendorId === shop.id && r.status === 'waiting'
      ).length
    }
  );
}

function add(call: CatalogCall, shop: CatalogShop, fail: CatalogFail): Response {
  const { body, user, requestId } = call;
  const product = mockCatalogState().products.find(({ id }) => id === body.product_id);
  if (!product) return fail(404, 'NOT_FOUND', 'Not found.');
  if (product.hidden) {
    const text = `${product.name} was just taken out of the catalog. Nothing was added.`;
    return fail(409, 'PRODUCT_NOT_ON_SALE', text);
  }
  if (!sells(shop, product.category_id)) {
    const text = `You are not registered to sell products of ${topOf(product.category_id).name}. Call partner support to add this group.`;
    return fail(403, 'VENDOR_GROUP_NOT_ALLOWED', text);
  }
  const sizeIds = ids(body.pack_size_ids).filter((id) => product.sizes.some((s) => s.id === id));
  const at = ids(body.location_ids).filter((id) => shop.locationIds.includes(id));
  const errors = [
    ...(sizeIds.length ? [] : [{ field: 'pack_size_ids', message: 'Pick at least one size.' }]),
    ...(shop.dark || at.length
      ? []
      : [{ field: 'location_ids', message: 'Pick at least one location.' }])
  ];
  if (errors.length) return fail(400, 'VALIDATION_FAILED', errors[0].message, { errors });
  const { added, alreadyThere } = addListings(shop, product, sizeIds, at);
  const rows = rowsOf(shop);
  return send(
    rows.filter(({ listing }) => added.includes(listing)).map((row) => toListing(row, rows, user)),
    requestId,
    200,
    { added: added.length, already_there: alreadyThere }
  );
}
