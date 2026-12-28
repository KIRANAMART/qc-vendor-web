import { afterEach, describe, expect, it, vi } from 'vitest';
import { DARK_STORE_OWNER, startBackend } from '@/features/listings/test-app';
import { stockOf } from '@/features/inventory/test-stock';

afterEach(() => vi.unstubAllGlobals());

// The rules the screens rely on; the real ones are in qc-backend docs/vendor-stock.md.
describe('mock stock API', () => {
  it('adds the same goods only once, and takes them back once', async () => {
    const backend = await startBackend();
    const { listing_id: id } = await stockOf(backend, 'PR-000102-1');
    const goods = { pieces: 5, idempotency_key: 'k1' };
    const first = await backend.send('POST', `inventory/stock/${id}/add`, goods);
    const again = await backend.send('POST', `inventory/stock/${id}/add`, goods);
    const { data } = await first.json();
    expect((await again.json()).data.id).toBe(data.id);
    expect(await stockOf(backend, 'PR-000102-1')).toMatchObject({ on_hand: 25 });
    await backend.send('POST', `inventory/additions/${data.id}/undo`);
    await backend.send('POST', `inventory/additions/${data.id}/undo`);
    expect(await stockOf(backend, 'PR-000102-1')).toMatchObject({ on_hand: 20 });
  });

  it('never lets the vendor count goods in our dark stores', async () => {
    const { send } = await startBackend(DARK_STORE_OWNER);
    const res = await send('POST', 'inventory/stock', { counts: [] });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'STOCK_COUNTED_BY_US' });
  });

  it('gives the downloaded list back without a change', async () => {
    const backend = await startBackend();
    const res = await backend.send('GET', 'inventory/stock/download?location_id=loc_jayanagar');
    const { uploadStockFile, fileOf } = await import('@/features/inventory/test-stock');
    const { id } = await uploadStockFile(backend, await res.text());
    expect((await fileOf(backend, id)).counts).toMatchObject({ change: 0, left_out: 0 });
  });
});
