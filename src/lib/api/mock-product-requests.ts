// In-memory product requests of the mock vendors (KAN-377), same rules and codes as qc-backend
// KAN-371. The form checks each field itself; here is what only the server knows.
import type { components } from '@kiranamart/api-vendor';
import type { MockVendorUser } from '@/lib/auth/adapters/mock-store';
import type { CatalogCall, CatalogFail, CatalogShop } from './mock-catalog';
import {
  categoryOf,
  listingsOfSizes,
  matches,
  onSale,
  outsideGroups,
  sells,
  send,
  sendPage,
  toProduct
} from './mock-catalog';
import {
  MOCK_CATEGORIES,
  mockCatalogState,
  mockPhoto,
  topOf,
  type MockRequest
} from './mock-catalog-store';

type Schemas = components['schemas'];
type NewRequest = Schemas['SendProductRequestAgainRequest'];

const MAX_WAITING = 50;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const FIXABLE = new Set(['photos_not_usable', 'details_wrong', 'other']);
const MOCK_URL = 'mock-photo:';

const OPTIONS: Schemas['RequestOptionsResource'] = {
  food_types: [
    { code: 'veg', label: 'Veg' },
    { code: 'non_veg', label: 'Non-veg' }
  ],
  storages: [
    { code: 'room_temperature', label: 'Room temperature' },
    { code: 'chilled', label: 'Chilled' },
    { code: 'frozen', label: 'Frozen' }
  ],
  countries: [
    { code: 'in', label: 'India' },
    { code: 'lk', label: 'Sri Lanka' },
    { code: 'np', label: 'Nepal' },
    { code: 'th', label: 'Thailand' }
  ],
  shelf_life_days: { min: 1, max: 1825 },
  units: ['g', 'kg', 'ml', 'l', 'piece', 'pack'],
  limits: {
    sizes: 20,
    photos: 6,
    photo_min_pixels: 800,
    photo_max_bytes: MAX_PHOTO_BYTES,
    photo_types: ['image/jpeg', 'image/png', 'image/webp'],
    waiting_requests: MAX_WAITING
  }
};

export function mockProductRequests(
  call: CatalogCall,
  shop: CatalogShop,
  fail: CatalogFail
): Response {
  const { method, path, requestId, user } = call;
  const [resource, id, action] = path;
  const notFound = () => fail(404, 'NOT_FOUND', 'Not found.');
  const state = mockCatalogState();
  const own = state.requests.filter(({ vendorId }) => vendorId === shop.id);

  if (resource === 'request-options') return send(OPTIONS, requestId);
  if (resource === 'product-check') return check(call, shop, own);
  if (id === 'uploads') return upload(call, shop, fail);
  if (!id) {
    if (method === 'GET') return list(call, own);
    return save(call, shop, fail);
  }

  const request = own.find((r) => r.id === id || r.number === id);
  if (!request) return notFound();
  if (method === 'GET') return send(toResource(request, shop, user), requestId);
  if (action === 'take-back') {
    if (request.status !== 'waiting') {
      const text = "We have just decided on this request, so it can't be taken back any more.";
      return fail(409, 'PRODUCT_REQUEST_ALREADY_DECIDED', text, {
        extensions: { request_status: request.status }
      });
    }
    request.status = 'withdrawn';
    request.withdrawn_at = new Date().toISOString();
    request.withdrawn_by = user.name;
    return send(toResource(request, shop, user), requestId);
  }
  if (action === 'send-again') {
    if (request.next) {
      const text = `This was sent again already as ${request.next.number}.`;
      return fail(409, 'PRODUCT_REQUEST_ALREADY_SENT_AGAIN', text, {
        extensions: { next: request.next }
      });
    }
    if (!canSendAgain(request)) {
      const text = "We can't sell this product, so it can't be sent again.";
      return fail(409, 'PRODUCT_REQUEST_CANT_SEND_AGAIN', text);
    }
    return save(call, shop, fail, request);
  }
  return notFound();
}

const canSendAgain = ({ status, reject_reason, next }: MockRequest) =>
  !next && (status === 'withdrawn' || (status === 'rejected' && FIXABLE.has(reject_reason ?? '')));

function toResource(request: MockRequest, shop: CatalogShop, user: MockVendorUser) {
  const { vendorId: _vendor, category_id, productId, ...rest } = request;
  const product = mockCatalogState().products.find(({ id }) => id === productId);
  const category = categoryOf(category_id);
  const became = request.sizes.flatMap((size) => (size.became ? [size.became.pack_size_id] : []));
  return {
    ...rest,
    attributes: answersOf(request),
    category: {
      id: category.id,
      path: category.path,
      food: category.food,
      medicine: category.medicine
    },
    product: product ? { id: product.id, number: product.number, name: product.name } : null,
    listings: listingsOfSizes(shop, became, user).filter(
      ({ location_id }) => location_id === null || request.location_ids.includes(location_id)
    ),
    can_send_again: canSendAgain(request)
  } satisfies Schemas['OwnProductRequestResource'];
}

const nameOf = (list: unknown[], code: string | null) =>
  (list as { code: string; label: string }[]).find((option) => option.code === code)?.label;

/** The answers as people read them. */
function answersOf({ food_type, storage, shelf_life, country_of_origin }: MockRequest) {
  const answers: [string, string | undefined | null][] = [
    ['Food type', nameOf(OPTIONS.food_types, food_type)],
    ['Storage', nameOf(OPTIONS.storages, storage)],
    ['Shelf life', shelf_life === null ? null : `${shelf_life} days`],
    ['Country of origin', nameOf(OPTIONS.countries, country_of_origin)]
  ];
  return answers.flatMap(([name, display]) => (display ? [{ name, display }] : []));
}

function list(call: CatalogCall, own: MockRequest[]): Response {
  const search = (call.query.get('search') ?? '').trim().toLowerCase();
  const status = call.query.get('status');
  const found = own.filter(
    ({ name, brand_name, number, sizes }) =>
      !search ||
      `${brand_name ?? ''} ${name} ${number}`.toLowerCase().includes(search) ||
      sizes.some(({ barcode }) => barcode === search)
  );
  const count = (wanted: string) => found.filter((r) => r.status === wanted).length;
  return sendPage(
    found
      .filter((request) => !status || request.status === status)
      .toSorted((a, b) => b.sent_at.localeCompare(a.sent_at)),
    call,
    (r): Schemas['OwnProductRequestListItemResource'] => ({
      id: r.id,
      number: r.number,
      status: r.status,
      name: r.name,
      brand_name: r.brand_name,
      sizes: r.sizes.map(({ label }) => label),
      photo_url: r.photos[0]?.url ?? null,
      sent_at: r.sent_at,
      sent_by: r.sent_by,
      reject_reason: r.reject_reason,
      product_name: mockCatalogState().products.find(({ id }) => id === r.productId)?.name ?? null,
      withdrawn_at: r.withdrawn_at,
      withdrawn_by: r.withdrawn_by,
      can_send_again: canSendAgain(r)
    }),
    {
      status_counts: {
        all: found.length,
        waiting: count('waiting'),
        approved: count('approved'),
        rejected: count('rejected'),
        withdrawn: count('withdrawn')
      }
    }
  );
}

function check(call: CatalogCall, shop: CatalogShop, own: MockRequest[]): Response {
  const search = (call.query.get('search') ?? '').trim();
  const text = search.toLowerCase();
  const products = onSale(shop);
  const product = products.find(
    ({ name, sizes }) =>
      name.toLowerCase() === text || sizes.some(({ barcode }) => barcode === search)
  );
  const words = text.split(/\s+/).filter((word) => word.length > 2 && !/^\d+$/.test(word));
  const waiting = own.find(
    (r) =>
      r.status === 'waiting' &&
      (`${r.brand_name ?? ''} ${r.name}`.toLowerCase().includes(text) ||
        r.sizes.some(({ barcode }) => barcode === search))
  );
  const answer: Schemas['CheckedProductResource'] = {
    product: product ? toProduct(product, shop) : null,
    outside_group: product ? null : (outsideGroups(shop, search)[0] ?? null),
    similar: product
      ? []
      : products
          .filter((p) => words.some((word) => matches(p, word)))
          .slice(0, 5)
          .map((p) => toProduct(p, shop)),
    waiting_request:
      waiting && !product
        ? {
            id: waiting.id,
            number: waiting.number,
            name: waiting.name,
            sizes: waiting.sizes.map(({ label }) => label),
            sent_at: waiting.sent_at
          }
        : null
  };
  return send(answer, call.requestId);
}

function upload(call: CatalogCall, shop: CatalogShop, fail: CatalogFail): Response {
  const { path, body, requestId } = call;
  const state = mockCatalogState();
  const [, , id, complete] = path;
  if (!id) {
    const size = Number(body.size_bytes);
    if (size > MAX_PHOTO_BYTES) {
      return fail(400, 'IMAGE_TOO_LARGE', 'This photo is too large. The limit is 10 MB.');
    }
    const uploadId = `up_${state.nextId++}`;
    const file_name = String(body.file_name);
    state.uploads.set(uploadId, { vendorId: shop.id, file_name, size, ready: false });
    const link: Schemas['ImageUploadResource'] = {
      id: uploadId,
      method: 'PUT',
      url: `${MOCK_URL}${uploadId}`,
      headers: { 'Content-Type': String(body.content_type) },
      expires_at: new Date(Date.now() + 300_000).toISOString()
    };
    return send(link, requestId, 201);
  }
  const started = state.uploads.get(id);
  if (!started || started.vendorId !== shop.id || complete !== 'complete') {
    return fail(404, 'NOT_FOUND', 'Not found.');
  }
  if (!started.ready) return fail(409, 'IMAGE_NOT_UPLOADED', 'The photo has not arrived yet.');
  const { file_name, width, height, url } = { ...mockPhoto(id, 'front'), ...started };
  return send({ id, file_name, width, height, url }, requestId);
}

export const isMockPhotoUrl = (url: string) => url.startsWith(MOCK_URL);

/** The signed PUT of the real storage. The bytes are not kept. */
export function mockPutPhoto(url: string): boolean {
  const upload = mockCatalogState().uploads.get(url.slice(MOCK_URL.length));
  if (upload) upload.ready = true;
  return upload !== undefined;
}

function save(
  { body, requestId, user }: CatalogCall,
  shop: CatalogShop,
  fail: CatalogFail,
  previous?: MockRequest
): Response {
  const state = mockCatalogState();
  const input = body as unknown as NewRequest;
  const waiting = state.requests.filter((r) => r.vendorId === shop.id && r.status === 'waiting');
  if (waiting.length >= MAX_WAITING) {
    const text = `You have ${MAX_WAITING} requests waiting. Wait for our answer, or take one back.`;
    return fail(409, 'PRODUCT_REQUEST_LIMIT_REACHED', text);
  }
  if (!MOCK_CATEGORIES.some(({ id }) => id === input.category_id)) {
    const errors = [{ field: 'category_id', message: 'Pick a category from the list.' }];
    return fail(400, 'VALIDATION_FAILED', errors[0].message, { errors });
  }
  if (!sells(shop, input.category_id)) {
    const text = `You are not registered to sell products of ${topOf(input.category_id).name}. Call partner support to add this group.`;
    return fail(403, 'VENDOR_GROUP_NOT_ALLOWED', text);
  }

  const errors: { field: string; message: string }[] = [];
  const duplicates: { field: string; product_id: string; number: string; name: string }[] = [];
  input.sizes.forEach(({ barcode }, i) => {
    if (!barcode) return;
    const field = `sizes.${i}.barcode`;
    const product = onSale(shop).find((p) => p.sizes.some((size) => size.barcode === barcode));
    const sent = waiting.find((r) => r.sizes.some((size) => size.barcode === barcode));
    if (product) {
      errors.push({ field, message: `We already have this barcode: ${product.name}.` });
      duplicates.push({
        field,
        product_id: product.id,
        number: product.number,
        name: product.name
      });
    } else if (sent) {
      errors.push({ field, message: `You already asked for it in ${sent.number}.` });
    }
  });
  const photos = input.photos.flatMap(({ kind, upload_id, photo_id }, i) => {
    const old = previous?.photos.find(({ id }) => id === photo_id);
    const sent = upload_id ? state.uploads.get(upload_id) : undefined;
    if (!old && !(sent?.ready && sent.vendorId === shop.id)) {
      errors.push({ field: `photos.${i}`, message: 'Upload this photo again.' });
      return [];
    }
    const id = old?.id ?? upload_id!;
    return [{ ...mockPhoto(id, kind), file_name: old?.file_name ?? sent!.file_name }];
  });
  if (errors.length) {
    return fail(400, 'VALIDATION_FAILED', errors[0].message, {
      errors,
      extensions: duplicates.length ? { duplicates } : {}
    });
  }

  const number = state.nextId++;
  const id = `req_${number}`;
  const request: MockRequest = {
    id,
    number: `NP-${String(number).padStart(6, '0')}`,
    vendorId: shop.id,
    status: 'waiting',
    name: input.name,
    brand_name: input.unbranded ? null : (input.brand_name ?? null),
    unbranded: input.unbranded ?? false,
    category_id: input.category_id,
    attributes: [],
    sold_as: input.sold_as,
    food_type: input.food_type ?? null,
    storage: input.storage ?? null,
    shelf_life: input.shelf_life ?? null,
    country_of_origin: input.country_of_origin ?? null,
    label: { maker: null, care: null, fssai: null, ingredients: null, ...input.label },
    sizes: input.sizes.map((size, i) => ({
      ...size,
      id: `${id}_s${i + 1}`,
      label: `${size.size} ${size.unit}`,
      barcode: size.barcode ?? null,
      became: null
    })),
    photos,
    location_ids: input.location_ids ?? [],
    vendor_note: input.vendor_note ?? null,
    sent_at: new Date().toISOString(),
    sent_by: user.name,
    decided_at: null,
    decision: null,
    reject_reason: null,
    message: null,
    withdrawn_at: null,
    withdrawn_by: null,
    productId: null,
    previous: previous ? { id: previous.id, number: previous.number } : null,
    next: null
  };
  state.requests.push(request);
  if (previous) previous.next = { id, number: request.number };
  return send(toResource(request, shop, user), requestId, 201);
}
