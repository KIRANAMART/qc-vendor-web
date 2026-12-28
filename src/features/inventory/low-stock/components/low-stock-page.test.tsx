import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { show, startBackend } from '@/features/listings/test-app';
import { currentAddress, startAt } from '@/features/listings/test-navigation';
import { stockOf, table } from '../../test-stock';
import { LowStockPage } from './low-stock-page';

vi.mock('next/navigation', () => import('@/features/listings/test-navigation'));
beforeEach(() => startAt('/inventory/low-stock'));
afterEach(() => vi.unstubAllGlobals());

const page = () => show(<LowStockPage canManage canAddLocation />);
const names = async () =>
  (await (await table('Low stock')).findAllByRole('rowheader')).map((cell) => cell.textContent);

describe('LowStockPage (INV-W3.3)', () => {
  it('lists what is out first, then what is closest to it', async () => {
    await startBackend();
    page();
    const shown = await names();
    expect(shown.slice(0, 3).join()).toMatch(/Ginger Biscuits/);
    expect(shown.slice(0, 3).join()).toMatch(/Maida/);
    // 22 of 60, 21 of 45, 35 of 50
    expect(shown.slice(3).join()).toMatch(/Sona Masoori.*Cumin.*Tomato/);
  });

  it('offers the one thing to do: sell again, or add goods', async () => {
    const backend = await startBackend();
    page();
    const list = await table('Low stock');
    fireEvent.click(
      await list.findByRole('button', { name: 'Sell it again: Ginger Biscuits, 150 g' })
    );
    await waitFor(() => expect(list.queryByText(/Ginger Biscuits/)).toBeNull());
    expect(await stockOf(backend, 'PR-000113-1')).toMatchObject({ status: 'in_stock' });
    fireEvent.click(list.getByRole('button', { name: 'Add goods: Tomato, 500 g' }));
    expect(currentAddress()).toMatch(/[?&]add=/);
    expect(await screen.findByRole('dialog', { name: 'Add new goods' })).toBeInTheDocument();
  });

  it('shows all locations together, with their names', async () => {
    await startBackend();
    startAt('/inventory/low-stock?location=all');
    page();
    const list = await table('Low stock');
    expect(await list.findByText(/JP Nagar/)).toBeInTheDocument();
    expect(list.getAllByText(/Jayanagar 4th Block/).length).toBeGreaterThan(1);
  });

  it('sets levels for many products at once', async () => {
    const backend = await startBackend();
    startAt('/inventory/low-stock?levels=1');
    page();
    const sheet = within(await screen.findByRole('dialog', { name: 'Set low stock levels' }));
    fireEvent.change(await sheet.findByRole('textbox', { name: 'Low at: Besan, 500 g' }), {
      target: { value: '12' }
    });
    fireEvent.change(sheet.getByRole('textbox', { name: 'Low at: Besan, 1 kg' }), {
      target: { value: '1.5' }
    });
    expect(sheet.getByRole('alert')).toHaveTextContent('Whole pieces only');
    expect(sheet.getByRole('button', { name: /^Save/ })).toBeDisabled();
    fireEvent.change(sheet.getByRole('textbox', { name: 'Low at: Besan, 1 kg' }), {
      target: { value: '8' }
    });
    fireEvent.click(sheet.getByRole('button', { name: 'Save 2 levels' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await stockOf(backend, 'PR-000102-2')).toMatchObject({ low_at: 8 });
  });
});
