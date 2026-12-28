import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DARK_STORE_OWNER, OWNER, show, startBackend } from '@/features/listings/test-app';
import { currentAddress, startAt } from '@/features/listings/test-navigation';
import { problem } from '@/lib/api/problem';
import { stockOf, table } from '../../test-stock';
import { MyStock } from './my-stock';

vi.mock('next/navigation', () => import('@/features/listings/test-navigation'));

beforeEach(() => startAt('/inventory'));
afterEach(() => vi.unstubAllGlobals());

const page = (canManage = true) =>
  show(<MyStock canManage={canManage} canAddProducts canAddLocation />);
const box = async (name: string) =>
  (await table('Stock')).findByRole('textbox', { name: `On the shelf: ${name}` });
const type = async (name: string, value: string) =>
  fireEvent.change(await box(name), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const rowOf = async (name: string) => {
  const actions = await (
    await table('Stock')
  ).findByRole('button', { name: `Actions for ${name}` });
  return within(actions.closest('tr')!);
};

describe('MyStock (INV-W3.1)', () => {
  it('saves several numbers in one go, with the number each one was typed over', async () => {
    const backend = await startBackend();
    startAt('/inventory?q=besan');
    page();
    await type('Besan, 500 g', '24');
    await type('Besan, 1 kg', '0');
    expect((await table('Stock')).getByText('Was 20')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Unsaved changes' })).toHaveTextContent(
      '2 numbers changed.'
    );
    press('Save 2 numbers');
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull());
    expect(backend.writes).toHaveLength(1);
    expect(backend.writes[0]).toMatchObject({
      path: 'inventory/stock',
      body: {
        counts: [
          { on_hand: 24, seen_on_hand: 20 },
          { on_hand: 0, seen_on_hand: 34 }
        ]
      }
    });
    expect(await box('Besan, 500 g')).toHaveValue('24');
    await waitFor(async () =>
      expect((await rowOf('Besan, 1 kg')).getByText('Out of stock')).toBeInTheDocument()
    );
  });

  it('refuses half pieces and less than open orders need, before anything is sent', async () => {
    const { writes } = await startBackend();
    startAt('/inventory?q=toned');
    page();
    await type('Toned Milk, 500 ml', '6');
    expect((await table('Stock')).getByRole('alert')).toHaveTextContent(
      '8 are in open orders, type 8 or more'
    );
    expect(await box('Toned Milk, 500 ml')).toBeInvalid();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await type('Toned Milk, 500 ml', '12.5');
    expect((await table('Stock')).getByRole('alert')).toHaveTextContent('Whole pieces only');
    await type('Toned Milk, 500 ml', '60');
    expect(screen.queryByRole('region')).toBeNull();
    expect(writes).toEqual([]);
  });

  it('asks once when a number goes up by more than 500', async () => {
    const { writes } = await startBackend();
    startAt('/inventory?q=besan');
    page();
    await type('Besan, 500 g', '2400');
    press('Save 1 number');
    const dialog = within(await screen.findByRole('dialog', { name: 'Is 2,400 right?' }));
    expect(writes).toEqual([]);
    fireEvent.click(dialog.getByRole('button', { name: 'Yes, save it' }));
    await waitFor(() => expect(writes[0]?.body).toMatchObject({ confirm_unusual: true }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the typed number when the stock moved meanwhile, and saves it the second time', async () => {
    const backend = await startBackend();
    startAt('/inventory?q=besan');
    page();
    await type('Besan, 500 g', '24');
    const { listing_id: id } = await stockOf(backend, 'PR-000102-1');
    await backend.send('POST', 'inventory/stock', {
      counts: [{ listing_id: id, on_hand: 18, seen_on_hand: 20 }]
    });
    press('Save 1 number');
    expect(await screen.findByText('1 number was not saved.')).toBeInTheDocument();
    expect(await box('Besan, 500 g')).toHaveValue('24');
    expect((await table('Stock')).getByText(/it is 18 now/)).toBeInTheDocument();
    press('Save 1 number');
    await waitFor(async () =>
      expect(await stockOf(backend, 'PR-000102-1')).toMatchObject({ on_hand: 24 })
    );
  });

  it('keeps everything typed when nothing was saved', async () => {
    await startBackend(OWNER, ({ method }) =>
      method === 'POST' ? problem(503, 'DOWN', 'Down', { requestId: 'req-9' }) : undefined
    );
    startAt('/inventory?q=besan');
    page();
    await type('Besan, 500 g', '24');
    press('Save 1 number');
    expect(await screen.findByText('Your numbers were not saved.')).toBeInTheDocument();
    expect(await box('Besan, 500 g')).toHaveValue('24');
    press('Undo all');
    expect(await box('Besan, 500 g')).toHaveValue('20');
  });

  it('marks as sold out at once, and keeps the number', async () => {
    const backend = await startBackend();
    startAt('/inventory?q=besan');
    page();
    const toggle = (await rowOf('Besan, 500 g')).getByRole('switch', {
      name: 'In stock: Besan, 500 g'
    });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    await waitFor(async () =>
      expect(
        (await rowOf('Besan, 500 g')).getByText(/^Marked by Ramesh Sharma/)
      ).toBeInTheDocument()
    );
    expect(backend.writes[0].path).toMatch(/\/mark-sold-out$/);
    expect(await box('Besan, 500 g')).toHaveValue('20');
    fireEvent.click((await rowOf('Besan, 500 g')).getByRole('switch'));
    await waitFor(async () =>
      expect(await stockOf(backend, 'PR-000102-1')).toMatchObject({ sold_out: null, to_sell: 20 })
    );
  });

  it('locks the switch when there is nothing to switch on', async () => {
    await startBackend();
    startAt('/inventory?q=toned');
    page();
    const toggle = (await rowOf('Toned Milk, 1 l')).getByRole('switch');
    expect(toggle).not.toBeChecked();
    expect(toggle).toBeDisabled();
  });

  it('shows what was never counted', async () => {
    await startBackend();
    startAt('/inventory?status=not_counted');
    page();
    expect(await box('Green Tea, 100 g')).toHaveValue('');
    expect(screen.getByRole('link', { name: 'Not counted2' })).toHaveAttribute('aria-current');
    expect(screen.getByText('Count each product once.')).toBeInTheDocument();
  });

  it('asks before another location throws the numbers away', async () => {
    await startBackend();
    page();
    await type('Besan, 500 g', '24');
    fireEvent.click(screen.getByRole('combobox', { name: 'Location' }));
    const other = await screen.findByRole('option', { name: /JP Nagar/ });
    fireEvent.pointerDown(other, { pointerType: 'mouse' });
    fireEvent.mouseMove(other);
    fireEvent.click(other);
    const dialog = within(await screen.findByRole('dialog', { name: 'Discard changes?' }));
    expect(dialog.getByText('1 changed number will be lost.')).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(currentAddress()).toMatch(/location=loc_jpnagar/));
    expect(await box('Besan, 500 g')).toHaveValue('27');
  });

  it('shows only the numbers to somebody who may not change them', async () => {
    await startBackend();
    startAt('/inventory?q=besan');
    page(false);
    const list = await table('Stock');
    await list.findByRole('button', { name: 'Actions for Besan, 500 g' });
    expect(list.queryByRole('textbox')).toBeNull();
    expect(list.queryByRole('switch')).toBeNull();
  });

  it('only shows goods in our dark stores, per store', async () => {
    const { writes } = await startBackend(DARK_STORE_OWNER);
    page();
    expect(await screen.findByText(/Our team counts them/)).toBeInTheDocument();
    const list = await table('Stock');
    await list.findByRole('button', { name: 'Actions for Onion, 1 kg' });
    expect(screen.queryByRole('textbox', { name: /On the shelf/ })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Change many with a file' })).toBeNull();
    expect(await screen.findByRole('combobox', { name: /store/i })).toBeInTheDocument();
    expect(writes).toEqual([]);
  });
});
