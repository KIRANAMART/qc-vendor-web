// Stock files of the mock backend (KAN-506): download, upload, check, save. A "worker" needs a moment
// for each step (workMs), so the screens show the same states as with the real queue.
import type { components } from '@kiranamart/api-vendor';
import { writeCsv } from '@/lib/csv';
import { readStockSheet } from '@/lib/inventory/stock-files';
import {
  isIn,
  send,
  sendPage,
  type CatalogCall,
  type CatalogFail,
  type CatalogShop,
  type Row
} from './mock-catalog';
import {
  belowReserved,
  needsGoods,
  reservedOf,
  skuOf,
  toStock,
  writeStock
} from './mock-stock-rows';
import { mockCounts, mockStockInfo, mockStockState, type MockStockFile } from './mock-stock-store';

type FileRow = components['schemas']['StockFileRowResource'];

const MOCK_URL = 'mock-stock-file:';
const HOUR = 3_600_000;
const MAX_PIECES = 99_999;

export const isMockStockFileUrl = (url: string) => url.startsWith(MOCK_URL);

/** The signed PUT of the real storage. */
export function mockPutStockFile(url: string, bytes: Uint8Array): boolean {
  const file = mockStockState().files.find(({ id }) => id === url.slice(MOCK_URL.length));
  if (file) file.text = new TextDecoder().decode(bytes);
  return file !== undefined;
}

export function mockStockFiles(
  call: CatalogCall,
  shop: CatalogShop,
  rows: Row[],
  fail: CatalogFail
): Response {
  const { method, path, query, requestId } = call;
  if (path[0] === 'stock') {
    const found = downloadRows(rows, query);
    if (path[1] === 'download-size') return send({ rows: found.length }, requestId);
    return new Response(toDownload(found, nameOf(shop, query.get('location_id'))), {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'X-Request-Id': requestId }
    });
  }
  const own = mockStockState().files.filter(({ vendorId }) => vendorId === shop.id);
  own.forEach((file) => goOn(file, rows));
  const [, id, action] = path;
  if (!id && method === 'GET') return sendPage(own.toReversed(), call, toFile);
  if (!id) return start(call, shop);

  const file = own.find((one) => one.id === id || one.number === id);
  if (!file) return fail(404, 'NOT_FOUND', 'Not found.');
  const wrongMoment = (what: string) =>
    fail(409, 'STOCK_FILE_WRONG_STATUS', `${file.number} can't ${what} now. Reload the page.`);
  if (method === 'GET') {
    if (!action) return send(toFile(file), requestId);
    if (action === 'rows') return fileRows(file, call);
    const text = action === 'file' ? file.text : errorFile(file);
    if (text === null) {
      return fail(
        404,
        'FILE_NOT_AVAILABLE',
        'This file is not there. Files are deleted after 30 days.'
      );
    }
    return send(
      {
        url: `data:text/csv;charset=utf-8,${encodeURIComponent(text)}`,
        file_name: action === 'file' ? file.file_name : `errors-${file.file_name}`,
        expires_at: new Date(Date.now() + 300_000).toISOString()
      },
      requestId
    );
  }
  if (action === 'check') {
    const again = ['checked', 'cancelled', 'failed'].includes(file.status) && !file.started_at;
    if (!again && file.status !== 'uploading') return wrongMoment('be checked');
    const sheet = readStockSheet(file.text ?? '');
    const wrong =
      'problem' in sheet
        ? sheet.problem
        : sheet.location && sheet.location.toLowerCase() !== file.location.name.toLowerCase()
          ? `This file is for ${sheet.location}. You chose ${file.location.name}.`
          : null;
    if (wrong !== null || 'problem' in sheet) {
      return fail(400, 'VALIDATION_FAILED', 'The request has invalid fields.', {
        errors: [{ field: 'file', message: wrong ?? '' }]
      });
    }
    Object.assign(file, {
      status: 'checking',
      rows: sheet.rows.length,
      counts: null,
      has_file: true,
      checked_at: null,
      finished_at: null,
      since: Date.now()
    });
    return send(toFile(file), requestId);
  }
  if (action === 'start') {
    const goesOn = file.status === 'failed' && file.started_at !== null;
    if (file.status !== 'checked' && !goesOn) return wrongMoment('be saved');
    if (!goesOn && Date.now() - Date.parse(file.checked_at!) > HOUR) {
      const text =
        'The check is more than an hour old and the stock may have changed. Check the file again.';
      return fail(409, 'STOCK_FILE_CHECK_TOO_OLD', text);
    }
    if (!goesOn && file.counts!.look_again > 0 && call.body.confirm_look_again !== true) {
      const text = 'Some rows changed since the download or go up by a lot. Look at them first.';
      return fail(409, 'STOCK_FILE_NEEDS_CONFIRMATION', text);
    }
    file.started_at ??= new Date().toISOString();
    Object.assign(file, { status: 'saving', since: Date.now() });
    return send(toFile(file), requestId);
  }
  if (action === 'cancel') {
    if (!['uploading', 'checking', 'checked'].includes(file.status)) {
      return wrongMoment('be cancelled');
    }
    Object.assign(file, { status: 'cancelled', finished_at: new Date().toISOString() });
    return send(toFile(file), requestId);
  }
  return fail(404, 'NOT_FOUND', 'Not found.');
}

const nameOf = (shop: CatalogShop, id: string | null) =>
  shop.vendor.locations.find((location) => location.id === id)?.name ?? '';

function downloadRows(rows: Row[], query: URLSearchParams): Row[] {
  const [category, only] = [query.get('category_id'), query.get('only')];
  return rows.filter(
    (row) =>
      row.listing.locationId === query.get('location_id') &&
      !row.product.hidden &&
      (!category || isIn(row.product.category_id, category)) &&
      (only !== 'low' || needsGoods(toStock(row))) &&
      (only !== 'not_counted' || row.listing.stock === null)
  );
}

const toDownload = (rows: Row[], location: string) =>
  writeCsv([
    ['sku', 'stock', 'stock_now', 'sold_out', 'low_at', 'location', 'product', 'size'],
    ...rows.map((row) => {
      const { sold_out: soldOut, low_at: level } = mockStockInfo(row.listing);
      const { stock } = row.listing;
      const size = [row.size.label, row.size.detail].filter(Boolean).join(', ');
      return [
        skuOf(row),
        stock,
        stock,
        soldOut ? 'yes' : '',
        level,
        location,
        row.product.name,
        size
      ];
    })
  ]);

const toFile = ({ vendorId: _v, text: _t, lines: _l, since: _s, ...file }: MockStockFile) => file;

function start({ body, user, requestId }: CatalogCall, shop: CatalogShop): Response {
  const state = mockStockState();
  const number = ++state.nextId;
  const locationId = String(body.location_id);
  const file: MockStockFile = {
    id: `sf_${number}`,
    number: `SF-${String(number).padStart(6, '0')}`,
    vendorId: shop.id,
    location: { id: locationId, name: nameOf(shop, locationId) },
    file_name: String(body.file_name),
    status: 'uploading',
    waits_for: null,
    rows: 0,
    counts: null,
    problem: null,
    has_file: false,
    has_error_file: false,
    created_by_name: user.name,
    created_at: new Date().toISOString(),
    checked_at: null,
    started_at: null,
    finished_at: null,
    text: null,
    lines: [],
    since: Date.now()
  };
  state.files.push(file);
  return send(
    {
      id: file.id,
      number: file.number,
      method: 'PUT',
      url: `${MOCK_URL}${file.id}`,
      headers: { 'Content-Type': 'text/csv' },
      expires_at: new Date(Date.now() + 300_000).toISOString()
    },
    requestId,
    201
  );
}

/** The worker: done with a step after workMs. */
function goOn(file: MockStockFile, rows: Row[]): void {
  if (Date.now() - file.since < mockStockState().workMs) return;
  if (file.status === 'checking') check(file, rows);
  else if (file.status === 'saving') save(file, rows);
}

class CellProblem extends Error {
  constructor(
    readonly column: string,
    message: string
  ) {
    super(message);
  }
}

function numberIn(column: string, cell: string, max: number): number | null {
  if (cell === '') return null;
  const match = /^(\d{1,9})(?:\.0+)?$/.exec(cell);
  if (!match || Number(match[1]) > max) {
    const text = `Write a whole number from 0 to ${max.toLocaleString('en-IN')}, like 24`;
    throw new CellProblem(column, text);
  }
  return Number(match[1]);
}

function check(file: MockStockFile, rows: Row[]): void {
  const sheet = readStockSheet(file.text ?? '');
  if ('problem' in sheet) return;
  const here = rows.filter(({ listing }) => listing.locationId === file.location.id);
  const find = (code: string) => {
    const wanted = code.replaceAll(/\s/g, '').toUpperCase();
    return here.find((row) => skuOf(row) === wanted || row.size.barcode === wanted);
  };
  file.lines = sheet.rows.map(({ line, cells }) => {
    const row = find(cells.sku!);
    const base: MockStockFile['lines'][number] = {
      line,
      sku: cells.sku!,
      listingId: row?.listing.id ?? null,
      product: row ? `${row.product.name}, ${row.size.label}` : null,
      status: 'left_out',
      written: cells.stock!,
      old_on_hand: row?.listing.stock ?? null,
      new_on_hand: null,
      sold_out: null,
      low_at: null,
      look_again: null,
      problem_column: null,
      problem: null
    };
    try {
      if (cells.sku === '') throw new CellProblem('sku', 'Fill in the SKU');
      if (!row) throw new CellProblem('sku', `You don't sell this at ${file.location.name}`);
      const twin = sheet.rows.find(
        (other) => other.line !== line && find(other.cells.sku!) === row
      );
      if (twin) {
        const text = `Line ${twin.line} has the same product. Keep one of them`;
        throw new CellProblem('sku', text);
      }
      return { ...base, ...plan(row, cells) };
    } catch (error) {
      if (!(error instanceof CellProblem)) throw error;
      return { ...base, problem_column: error.column, problem: error.message };
    }
  });
  const now = new Date().toISOString();
  Object.assign(file, { status: 'checked', checked_at: now, ...countLines(file, rows) });
}

function plan(row: Row, cells: Record<string, string>): Partial<FileRow> {
  const info = mockStockInfo(row.listing);
  const now = row.listing.stock;
  const typed = numberIn('stock', cells.stock!, MAX_PIECES);
  const downloaded = numberIn('stock_now', cells.stock_now!, MAX_PIECES);
  const next = typed === downloaded || typed === now ? null : typed;
  if (next !== null && next < reservedOf(row)) {
    throw new CellProblem('stock', belowReserved(reservedOf(row)));
  }
  const mark = cells.sold_out!.toLowerCase();
  if (!['', 'yes', 'no'].includes(mark)) {
    throw new CellProblem('sold_out', 'Write yes or no, or leave it empty');
  }
  const soldOut =
    mark === '' || (mark === 'yes') === (info.sold_out !== null) ? null : mark === 'yes';
  const none = cells.low_at!.toLowerCase() === '[none]';
  const level = none ? null : numberIn('low_at', cells.low_at!, 9999);
  const newLevel = none ? info.low_at !== null : level !== null && level !== info.low_at;
  const moved = downloaded !== null && now !== null && downloaded !== now;
  return {
    status: next === null && soldOut === null && !newLevel ? 'unchanged' : 'checked',
    new_on_hand: next,
    sold_out: soldOut,
    low_at: newLevel ? { to: level } : null,
    look_again: next === null ? null : moved ? 'moved' : next - (now ?? 0) > 500 ? 'large' : null
  };
}

const open = (line: FileRow) => line.status === 'checked';

function countLines({ lines }: MockStockFile, rows: Row[]) {
  const count = (test: (line: MockStockFile['lines'][number]) => boolean) =>
    lines.filter(test).length;
  const used = (line: FileRow) => open(line) || line.status === 'saved';
  const numbers = (line: FileRow) => used(line) && line.new_on_hand !== null;
  const outAfter = (line: MockStockFile['lines'][number]) => {
    const row = rows.find(({ listing }) => listing.id === line.listingId);
    const left = (line.new_on_hand ?? line.old_on_hand ?? 0) - (row ? reservedOf(row) : 0);
    return used(line) && (line.sold_out === true || left <= 0);
  };
  return {
    has_error_file: lines.some(({ status }) => status === 'left_out'),
    counts: mockCounts({
      change: count(open),
      up: count((line) => numbers(line) && line.new_on_hand! > (line.old_on_hand ?? 0)),
      down: count((line) => numbers(line) && line.new_on_hand! < (line.old_on_hand ?? 0)),
      first: count((line) => numbers(line) && line.old_on_hand === null),
      sold_out: count((line) => used(line) && line.sold_out === true),
      sell_again: count((line) => used(line) && line.sold_out === false),
      levels: count((line) => used(line) && line.low_at !== null),
      unchanged: count(({ status }) => status === 'unchanged'),
      left_out: count(({ status }) => status === 'left_out'),
      look_again: count((line) => open(line) && line.look_again !== null),
      out_after: count(outAfter),
      saved: count(({ status }) => status === 'saved')
    })
  };
}

function save(file: MockStockFile, rows: Row[]): void {
  for (const line of file.lines) {
    const row = rows.find(({ listing }) => listing.id === line.listingId);
    if (line.status !== 'checked' || !row) continue;
    // Checked again: an order can have come in since.
    if (line.new_on_hand !== null && line.new_on_hand < reservedOf(row)) {
      const problem = belowReserved(reservedOf(row));
      Object.assign(line, { status: 'left_out', problem_column: 'stock', problem });
      continue;
    }
    const info = mockStockInfo(row.listing);
    if (line.new_on_hand !== null) {
      writeStock(row, line.new_on_hand, file.created_by_name, {
        source: 'file',
        number: file.number,
        file_name: file.file_name
      });
    }
    if (line.low_at) info.low_at = line.low_at.to;
    if (line.sold_out === false) info.sold_out = null;
    if (line.sold_out === true) {
      info.sold_out = { at: new Date().toISOString(), by_name: file.created_by_name };
    }
    line.status = 'saved';
  }
  const now = new Date().toISOString();
  Object.assign(file, { status: 'saved', finished_at: now, ...countLines(file, rows) });
}

function fileRows({ lines }: MockStockFile, call: CatalogCall): Response {
  const show = call.query.get('show');
  const shown = lines.filter(({ status, look_again: look }) => {
    if (show === 'problems') return status === 'left_out';
    if (show === 'look_again') return status === 'checked' && look !== null;
    return show !== 'changes' || status === 'checked' || status === 'saved';
  });
  return sendPage(shown, call, ({ listingId: _, ...line }) => line);
}

const errorFile = ({ lines }: MockStockFile) => {
  const wrong = lines.filter(({ status }) => status === 'left_out');
  if (wrong.length === 0) return null;
  return writeCsv([
    ['line', 'problem', 'sku', 'stock'],
    ...wrong.map(({ line, problem, sku, written }) => [line, problem, sku, written])
  ]);
};
