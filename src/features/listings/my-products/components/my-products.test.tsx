import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DARK_STORE_OWNER, OWNER, show, startBackend } from '../../test-app';
import { currentAddress, startAt } from '../../test-navigation';
import { MyProducts } from './my-products';

vi.mock('next/navigation', () => import('../../test-navigation'));

beforeEach(() => startAt('/products'));
afterEach(() => vi.unstubAllGlobals());

const table = async () => within(await screen.findByRole('table', { name: 'Products' }));
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('MyProducts', () => {
  it('pauses with the switch, and says who did it', async () => {
    const { writes } = await startBackend();
    show(<MyProducts canManage canAddLocation />);
    const list = await table();
    fireEvent.click(list.getByRole('switch', { name: 'Sell Besan, 500 g' }));
    await waitFor(() =>
      expect(list.getByRole('switch', { name: 'Sell Besan, 500 g' })).not.toBeChecked()
    );
    expect(writes.map(({ path }) => path)).toEqual([
      expect.stringMatching(/^catalog\/listings\/.+\/pause$/)
    ]);
    const row = list.getByRole('switch', { name: 'Sell Besan, 500 g' }).closest('tr')!;
    expect(within(row).getByText(/^By you, /)).toBeInTheDocument();
  });

  it('puts the switch back when it did not work', async () => {
    await startBackend(OWNER, ({ method }) =>
      method === 'POST' ? Response.json({}, { status: 503 }) : undefined
    );
    show(<MyProducts canManage canAddLocation />);
    const list = await table();
    fireEvent.click(list.getByRole('switch', { name: 'Sell Besan, 500 g' }));
    await waitFor(() =>
      expect(list.getByRole('switch', { name: 'Sell Besan, 500 g' })).toBeEnabled()
    );
    expect(list.getByRole('switch', { name: 'Sell Besan, 500 g' })).toBeChecked();
  });

  it('keeps tab and search in the address', async () => {
    await startBackend();
    show(<MyProducts canManage canAddLocation />);
    await table();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'onion' } });
    await waitFor(() => expect(currentAddress()).toBe('/products?q=onion'));
    await waitFor(async () => expect((await table()).queryByText('Besan')).toBeNull());
    expect(screen.getByRole('link', { name: /^Paused/ })).toHaveAttribute(
      'href',
      '/products?q=onion&status=paused'
    );
  });

  it('several at once: says what could not be removed', async () => {
    await startBackend();
    startAt('/products?q=toned');
    show(<MyProducts canManage canAddLocation />);
    const list = await table();
    fireEvent.click(list.getByRole('checkbox', { name: /all/i }));
    const bar = within(await screen.findByRole('toolbar', { name: 'Selected products' }));
    expect(bar.getByText('2 selected')).toBeInTheDocument();
    fireEvent.click(bar.getByRole('button', { name: 'Remove' }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: /Remove/ }));
    await waitFor(async () => expect((await table()).getAllByRole('switch')).toHaveLength(1));
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('only looks without the permission to change', async () => {
    await startBackend();
    show(<MyProducts canManage={false} canAddLocation={false} />);
    const list = await table();
    expect(list.queryByRole('switch')).toBeNull();
    expect(list.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Add products' })).toBeNull();
  });

  it('stock in our dark stores: no location to pick', async () => {
    await startBackend(DARK_STORE_OWNER);
    show(<MyProducts canManage canAddLocation />);
    await screen.findByRole('heading', { name: 'Products' });
    await waitFor(() => expect(screen.queryByRole('status', { name: /Loading/ })).toBeNull());
    expect(screen.queryByRole('combobox', { name: 'Location' })).toBeNull();
  });

  it('without a location only the owner is asked to add one', async () => {
    await startBackend(OWNER, ({ path }) =>
      path === 'partners/locations' ? Response.json({ data: [], meta: { limit: 20 } }) : undefined
    );
    show(<MyProducts canManage canAddLocation={false} />);
    expect(await screen.findByText(/The owner has to add one first/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Add location' })).toBeNull();
  });

  it('shows Try again when the list does not load', async () => {
    let broken = true;
    await startBackend(OWNER, ({ path }) =>
      broken && path === 'catalog/listings' ? Response.json({}, { status: 503 }) : undefined
    );
    show(<MyProducts canManage canAddLocation />);
    await screen.findByText(/Couldn't load your products/);
    broken = false;
    fireEvent.click(button('Try again'));
    expect((await table()).getByText('Banana, Robusta')).toBeInTheDocument();
  });
});
