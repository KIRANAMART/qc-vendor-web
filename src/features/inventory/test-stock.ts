import { screen, within } from '@testing-library/react';
import type { startBackend } from '@/features/listings/test-app';
import { mockPutStockFile } from '@/lib/api/mock-stock-files';
import type { StockFile, StockItem } from './types';

type Backend = Awaited<ReturnType<typeof startBackend>>;

export const HOME = 'loc_jayanagar'; // "Jayanagar 4th Block", the first location of the owner

export const table = async (name: string) => within(await screen.findByRole('table', { name }));

export async function stockOf({ send }: Backend, sku: string, location = HOME) {
  const path = `inventory/stock?location_id=${location}&per_page=100`;
  const { data } = (await (await send('GET', path)).json()) as { data: StockItem[] };
  return data.find((item) => item.sku === sku)!;
}

/** Sends a file like the upload route, up to the check. */
export async function uploadStockFile({ send }: Backend, csv: string, location = HOME) {
  const start = await send('POST', 'inventory/stock-files', {
    location_id: location,
    file_name: 'stock-jayanagar.csv',
    size_bytes: csv.length
  });
  const { id, url } = (await start.json()).data as { id: string; url: string };
  mockPutStockFile(url, new TextEncoder().encode(csv));
  const answer = await send('POST', `inventory/stock-files/${id}/check`);
  return { status: answer.status, body: await answer.json(), id };
}

export async function fileOf({ send }: Backend, id: string): Promise<StockFile> {
  return (await (await send('GET', `inventory/stock-files/${id}`)).json()).data;
}
