import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { show, startBackend } from '@/features/listings/test-app';
import { currentAddress, startAt } from '@/features/listings/test-navigation';
import { MyStock } from '../../stock/components/my-stock';
import { stockOf } from '../../test-stock';

vi.mock('next/navigation', () => import('@/features/listings/test-navigation'));
afterEach(() => vi.unstubAllGlobals());

async function open(panel: string, sku: string) {
  const backend = await startBackend();
  const item = await stockOf(backend, sku);
  startAt(`/inventory?${panel}=${item.listing_id}`);
  show(<MyStock canManage canAddProducts canAddLocation />);
  return { backend, sheet: within(await screen.findByRole('dialog')) };
}

describe('panels of one product', () => {
  it('adds new goods to the shelf and sells a sold out product again', async () => {
    const { backend, sheet } = await open('add', 'PR-000113-1');
    fireEvent.change(await sheet.findByLabelText('How many came in'), { target: { value: '24' } });
    expect(sheet.getByText('36')).toBeInTheDocument();
    expect(sheet.getByRole('checkbox', { name: 'Sell it again now' })).toBeChecked();
    fireEvent.click(sheet.getByRole('button', { name: 'Add goods' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(currentAddress()).toBe('/inventory');
    expect(backend.writes[0].body).toMatchObject({
      pieces: 24,
      sell_again: true,
      idempotency_key: expect.any(String)
    });
    expect(await stockOf(backend, 'PR-000113-1')).toMatchObject({ on_hand: 36, sold_out: null });
  });

  it('saves the low stock level, also for every location', async () => {
    const { backend, sheet } = await open('level', 'PR-000102-1');
    fireEvent.change(await sheet.findByLabelText('Low when'), { target: { value: '30' } });
    fireEvent.click(sheet.getByRole('radio', { name: /All my locations/ }));
    fireEvent.click(sheet.getByRole('button', { name: 'Save level' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(backend.writes[0].body).toMatchObject({ all_locations: true });
    expect(await stockOf(backend, 'PR-000102-1')).toMatchObject({ low_at: 30, status: 'low' });
    expect(await stockOf(backend, 'PR-000102-1', 'loc_jpnagar')).toMatchObject({ low_at: 30 });
  });

  it('names the orders that hold pieces', async () => {
    const { sheet } = await open('orders', 'PR-000121-1');
    const orders = within(await sheet.findByRole('list', { name: 'Orders' }));
    expect(orders.getAllByRole('listitem')).toHaveLength(2);
    expect(orders.getByText(/Customer is paying/)).toBeInTheDocument();
  });

  it('shows the history, newest first', async () => {
    const { sheet } = await open('history', 'PR-000121-1');
    const lines = within(await sheet.findByRole('list', { name: 'Stock changes' }));
    const [newest, , goods] = lines.getAllByRole('listitem');
    expect(newest).toHaveTextContent('−2Order packed');
    expect(goods).toHaveTextContent('+48New goods');
    expect(lines.getByText('From a file')).toBeInTheDocument();
  });
});
