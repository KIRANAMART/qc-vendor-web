import { describe, expect, it, vi } from 'vitest';
import { sendStockFile } from './send-stock-file';
import { MAX_STOCK_FILE_BYTES } from './stock-files';

const env = { AUTH_MODE: 'laravel', VENDOR_API_URL: 'http://backend.test' };
const LINK = 'http://storage.test/bucket/key?signature=secret';

const upload = (body: BodyInit = 'sku', name = 'stock.csv', cookie = 'qc_vnd_at=tok') =>
  new Request(`http://vendor.test/api/inventory/stock-files?location=loc_1&name=${name}`, {
    method: 'POST',
    headers: { 'content-type': 'text/csv', cookie },
    body
  });
const backend = () =>
  vi.fn(async (input: string | URL | Request, _init?: RequestInit) => {
    const url = String(input);
    if (url === LINK) return new Response(null);
    if (url.endsWith('/check')) return Response.json({ data: { status: 'checking' } });
    const headers = { 'Content-Type': 'text/csv' };
    return Response.json({ data: { id: 'sf_1', method: 'PUT', url: LINK, headers } });
  });

describe('sendStockFile', () => {
  it('asks for a link, sends the file to storage and starts the check', async () => {
    const fetch = backend();
    const res = await sendStockFile(upload(), { env, fetch });
    expect(await res.json()).toEqual({ data: { status: 'checking' } });
    const base = 'http://backend.test/vendor/v1/inventory/stock-files';
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      base,
      LINK,
      `${base}/sf_1/check`
    ]);
    expect(await new Response(fetch.mock.calls[0][1]?.body).json()).toEqual({
      location_id: 'loc_1',
      file_name: 'stock.csv',
      size_bytes: 3
    });
    // The vendor's token goes to our backend only, never to the storage.
    expect(fetch.mock.calls[1][1]?.headers).toEqual({ 'Content-Type': 'text/csv' });
  });

  it('refuses another type, a too large file, and a visitor', async () => {
    const fetch = backend();
    expect((await sendStockFile(upload('x', 'stock.xlsx'), { env, fetch })).status).toBe(400);
    const big = upload(new Uint8Array(MAX_STOCK_FILE_BYTES + 1));
    expect(await (await sendStockFile(big, { env, fetch })).json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'file', message: 'The file is larger than 10 MB.' }]
    });
    expect((await sendStockFile(upload('x', 'stock.csv', ''), { env, fetch })).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});
