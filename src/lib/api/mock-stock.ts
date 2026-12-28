// In-memory /vendor/v1/inventory for AUTH_MODE=mock (KAN-506): same paths, rules and codes as
// qc-backend KAN-502 (docs/vendor-stock.md). Stock files: mock-stock-files.ts.
import type { components } from '@kiranamart/api-vendor';
import {
  isIn,
  rowsOf,
  send,
  sendPage,
  shopOf,
  type CatalogCall,
  type CatalogFail,
  type Row
} from './mock-catalog';
import { mockStockFiles } from './mock-stock-files';
import {
  belowReserved,
  isOut,
  needsGoods,
  reservedOf,
  toStock,
  withoutLevel,
  writeStock,
  type StockRow
} from './mock-stock-rows';
import { mockStockInfo, mockStockState, type MockMovement } from './mock-stock-store';
import { problem } from './problem';

type Schemas = components['schemas'];

const MAX_PIECES = 99_999;
const LARGE_INCREASE = 500;
const UNDO_MS = 15 * 60_000;
const STOPPED = "We took this product off sale, so its stock can't be changed.";

export function mockStock(call: CatalogCall): Response {
  const { method, path, permissions, requestId, user, query } = call;
  const fail: CatalogFail = (status, code, detail, extra) =>
    problem(status, code, detail, { requestId, ...extra });
  const shop = shopOf(user);
  if (!shop) return fail(404, 'NOT_FOUND', 'Not found.');
  if (!permissions.includes(method === 'GET' ? 'inventory.view' : 'inventory.manage')) {
    return fail(403, 'FORBIDDEN', 'You do not have permission to do this.');
  }
  const rows = rowsOf(shop);
  const [resource, id, action] = path;
  const isLevels = method === 'PUT' && resource === 'stock' && id === 'levels';
  if (shop.dark && !isLevels && (method !== 'GET' || id === 'download' || id === 'download-size')) {
    const text =
      'Your stock is in our dark stores, so our staff count it. You can only set the low stock level.';
    return fail(409, 'STOCK_COUNTED_BY_US', text);
  }
  if (resource === 'stock-files' || id === 'download' || id === 'download-size') {
    return mockStockFiles(call, shop, rows, fail);
  }
  if (method === 'GET' && path.length === 1) {
    if (resource === 'stock') return list(call, rows);
    if (resource === 'low-stock') return lowStock(call, rows);
  }
  if (method === 'POST' && resource === 'stock' && !id) return save(call, rows, fail);
  if (isLevels) return saveLevels(call, rows, fail);
  if (method === 'POST' && resource === 'additions' && action === 'undo') {
    return undoGoods(call, rows, id!, fail);
  }
  const row = resource === 'stock' ? rows.find(({ listing }) => listing.id === id) : undefined;
  if (!row) {
    return fail(404, 'LISTING_NOT_FOUND', 'This product is not on your list any more.');
  }
  const info = mockStockInfo(row.listing);
  if (method === 'GET' && action === 'reserved') return send(info.orders, requestId);
  if (method === 'GET' && action === 'history') {
    return history(info.history, query, requestId);
  }
  if (row.product.hidden) return fail(409, 'LISTING_STOPPED', STOPPED);
  if (method === 'POST' && (action === 'mark-sold-out' || action === 'sell-again')) {
    if (row.listing.stock === null) {
      const text = 'This product has no stock number yet. Type how many are on the shelf first.';
      return fail(409, 'STOCK_NOT_COUNTED', text);
    }
    if (action === 'sell-again') info.sold_out = null;
    else info.sold_out ??= { at: new Date().toISOString(), by_name: user.name };
    return new Response(null, { status: 204, headers: { 'X-Request-Id': requestId } });
  }
  if (method === 'POST' && action === 'add') return addGoods(call, row, fail);
  return fail(404, 'NOT_FOUND', 'Not found.');
}

const placed = ({ query }: CatalogCall, rows: Row[]) =>
  rows.filter(
    ({ listing }) => !query.get('location_id') || listing.locationId === query.get('location_id')
  );

const has = (stock: StockRow, wanted: string | null) => {
  if (wanted === 'out') return isOut(stock);
  if (wanted === 'no_level') return withoutLevel(stock);
  return !wanted || stock.status === wanted;
};

function list(call: CatalogCall, rows: Row[]): Response {
  const { query } = call;
  const status = query.get('status');
  const listing = query.get('listing_id');
  const category = query.get('category_id');
  const search = (query.get('search') ?? '').trim().toLowerCase();
  const here = placed(call, rows).map((row) => ({
    row,
    stock: toStock(row, query.get('store_id'))
  }));
  const found = here.filter(
    ({ row: { product, size }, stock }) =>
      has(stock, status) &&
      (!listing || stock.listing_id === listing) &&
      (!category || isIn(product.category_id, category)) &&
      (!search ||
        size.barcode?.startsWith(search) ||
        `${product.brand?.name ?? ''} ${product.name} ${size.label} ${size.detail ?? ''}`
          .toLowerCase()
          .includes(search))
  );
  const count = (wanted: string) => here.filter(({ stock }) => has(stock, wanted)).length;
  return sendPage(found, call, ({ stock }) => stock, {
    // The tabs count everything at this place, also while somebody searches.
    status_counts: {
      all: here.length,
      low: count('low'),
      out: count('out'),
      not_counted: count('not_counted'),
      low_stock: here.filter(({ stock }) => needsGoods(stock)).length
    },
    without_level: count('no_level')
  });
}

const share = (stock: StockRow) =>
  isOut(stock) ? -1 : stock.to_sell / Math.max(1, stock.low_at ?? 1);

function lowStock(call: CatalogCall, rows: Row[]): Response {
  const { query } = call;
  const here = placed(call, rows).map((row) => toStock(row, query.get('store_id')));
  const low = here.filter(needsGoods);
  const status = query.get('status');
  const shown = low
    .filter((stock) => !status || isOut(stock) === (status === 'out'))
    .toSorted((a, b) => share(a) - share(b));
  const out = low.filter(isOut).length;
  return sendPage(shown, call, (stock) => stock, {
    status_counts: { all: low.length, out, low: low.length - out },
    without_level: here.filter(withoutLevel).length
  });
}

function history(all: MockMovement[], query: URLSearchParams, requestId: string): Response {
  const size = Number(query.get('per_page')) || 20;
  const from = Number(query.get('cursor')) || 0;
  return send(all.slice(from, from + size), requestId, 200, {
    path: null,
    per_page: size,
    next_cursor: from + size < all.length ? String(from + size) : null,
    prev_cursor: null
  });
}

function save({ body, user, requestId }: CatalogCall, rows: Row[], fail: CatalogFail): Response {
  const { counts, confirm_unusual: confirmed } =
    body as unknown as Schemas['SaveVendorCountsRequest'];
  const wrong = counts.findIndex(
    ({ on_hand: n }) => !Number.isInteger(n) || n < 0 || n > MAX_PIECES
  );
  if (wrong >= 0) {
    const message = 'Type a whole number from 0 to 99,999.';
    return fail(400, 'VALIDATION_FAILED', message, {
      errors: [{ field: `counts.${wrong}.on_hand`, message }]
    });
  }
  const done: string[] = [];
  const failed: Schemas['ChangedVendorStockResource']['failed'] = [];
  for (const { listing_id: id, on_hand: wanted, seen_on_hand: seen } of counts) {
    const row = rows.find(({ listing }) => listing.id === id);
    const onHand = row?.listing.stock ?? null;
    const reserved = row ? reservedOf(row) : null;
    const refuse = (code: string, message: string) =>
      failed.push({ listing_id: id, code, message, on_hand: onHand, reserved });
    if (!row) refuse('LISTING_NOT_FOUND', 'This product is not on your list any more.');
    else if (row.product.hidden) refuse('LISTING_STOPPED', STOPPED);
    else if (seen !== onHand) {
      const text = `The stock changed while you were typing, it is ${onHand} now. Check the shelf and save again.`;
      refuse('STOCK_CHANGED', text);
    } else if (wanted < reserved!) {
      refuse('STOCK_BELOW_RESERVED', belowReserved(reserved!));
    } else if (!confirmed && wanted - (onHand ?? 0) > LARGE_INCREASE) {
      refuse('STOCK_NEEDS_CONFIRMATION', `That is ${wanted - (onHand ?? 0)} more than before.`);
    } else {
      writeStock(row, wanted, user.name, {});
      done.push(id);
    }
  }
  return send({ done, failed }, requestId);
}

function saveLevels({ body, requestId }: CatalogCall, rows: Row[], fail: CatalogFail): Response {
  const { levels, all_locations: everywhere } =
    body as unknown as Schemas['SaveListingLevelsRequest'];
  const targets = levels.map(({ listing_id: id, low_at: level }) => ({
    row: rows.find(({ listing }) => listing.id === id),
    level
  }));
  if (targets.some(({ row }) => !row)) {
    return fail(404, 'LISTING_NOT_FOUND', 'This product is not on your list any more.');
  }
  let saved = 0;
  for (const { row, level } of targets) {
    for (const other of rows) {
      if (other !== row && !(everywhere && other.size === row!.size)) continue;
      mockStockInfo(other.listing).low_at = level;
      saved++;
    }
  }
  return send({ saved }, requestId);
}

function addGoods({ body, user, requestId }: CatalogCall, row: Row, fail: CatalogFail): Response {
  const { goods } = mockStockState();
  const info = mockStockInfo(row.listing);
  const [pieces, key] = [Number(body.pieces), String(body.idempotency_key)];
  const sent = goods.find((one) => one.key === key);
  if (sent && (sent.listingId !== row.listing.id || sent.pieces !== pieces)) {
    const text = 'This key belongs to other goods. Use a new one.';
    return fail(409, 'IDEMPOTENCY_KEY_REUSED', text);
  }
  if ((row.listing.stock ?? 0) + pieces > MAX_PIECES) {
    const text = 'One product can have up to 99,999 pieces at a location.';
    return fail(409, 'STOCK_TOO_LARGE', text);
  }
  const added = sent ?? {
    id: `vg_${mockStockState().nextId++}`,
    listingId: row.listing.id,
    pieces,
    key,
    added_at: new Date().toISOString(),
    added_by_name: user.name,
    sold_again: body.sell_again === true && info.sold_out !== null,
    undone: false
  };
  if (!sent) {
    goods.push(added);
    writeStock(row, (row.listing.stock ?? 0) + pieces, user.name, {
      type: 'receive',
      source: 'new_goods'
    });
    if (added.sold_again) info.sold_out = null;
  }
  return send(toGoods(added), requestId, 201);
}

const toGoods = ({ listingId, key: _, ...goods }: ReturnType<typeof goodsOf>) => ({
  ...goods,
  listing_id: listingId
});
const goodsOf = (id: string) => mockStockState().goods.find((one) => one.id === id)!;

function undoGoods(
  { user, requestId }: CatalogCall,
  rows: Row[],
  id: string,
  fail: CatalogFail
): Response {
  const goods = goodsOf(id);
  const row = rows.find(({ listing }) => listing.id === goods?.listingId);
  if (!row) return fail(404, 'NOT_FOUND', 'Not found.');
  if (goods.undone) return send(toGoods(goods), requestId);
  if (Date.now() - Date.parse(goods.added_at) > UNDO_MS) {
    const text =
      'The number was changed since, or it is too long ago. Type the right number instead.';
    return fail(409, 'GOODS_UNDO_TOO_LATE', text);
  }
  const left = (row.listing.stock ?? 0) - goods.pieces;
  if (left < reservedOf(row)) {
    const text = "Some of these pieces are in orders already, so they can't be taken back.";
    return fail(409, 'GOODS_IN_ORDERS', text);
  }
  writeStock(row, left, user.name, { source: 'new_goods' });
  if (goods.sold_again) {
    mockStockInfo(row.listing).sold_out = { at: new Date().toISOString(), by_name: user.name };
  }
  goods.undone = true;
  return send(toGoods(goods), requestId);
}
