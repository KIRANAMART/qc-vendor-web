import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OWNER, show, startBackend } from '../../test-app';
import { currentAddress, startAt } from '../../test-navigation';
import { Catalog } from './catalog';

vi.mock('next/navigation', () => import('../../test-navigation'));
afterEach(() => vi.unstubAllGlobals());

const table = async () => within(await screen.findByRole('table', { name: 'Catalog' }));

describe('Catalog', () => {
  it('adds the ticked sizes at the ticked locations', async () => {
    const { writes } = await startBackend();
    startAt('/products/catalog?q=basmati');
    show(<Catalog canManage />);
    fireEvent.click((await table()).getByRole('button', { name: 'Add Basmati Rice' }));
    expect(currentAddress()).toBe('/products/catalog?q=basmati&add=basmati');
    const panel = within(await screen.findByRole('dialog', { name: 'Add to my products' }));
    // Two sizes: the vendor has to pick.
    fireEvent.click(await panel.findByRole('button', { name: /^Add/ }));
    expect(panel.getByText('Pick at least one size')).toBeInTheDocument();
    expect(writes).toEqual([]);
    fireEvent.click(panel.getByRole('checkbox', { name: '5 kg' }));
    fireEvent.click(panel.getByRole('checkbox', { name: 'JP Nagar' }));
    fireEvent.click(panel.getByRole('button', { name: 'Add 1 size' }));
    await waitFor(() => expect(currentAddress()).toBe('/products/catalog?q=basmati'));
    expect(writes[0].body).toEqual({
      product_id: 'basmati',
      pack_size_ids: ['basmati_2'],
      location_ids: ['loc_jayanagar']
    });
    expect(
      await (await table()).findByRole('button', { name: 'Add a size for Basmati Rice' })
    ).toBeInTheDocument();
  });

  it('leads from a search without a result to a request', async () => {
    await startBackend();
    startAt('/products/catalog?q=dragon+fruit');
    show(<Catalog canManage />);
    await screen.findByText("We don't have this product yet");
    const links = screen.getAllByRole('link', { name: 'Request a new product' });
    expect(links.map((link) => link.getAttribute('href'))).toContain(
      '/products/requests/new?name=dragon+fruit'
    );
  });

  it('explains a product of a group the shop is not registered for', async () => {
    await startBackend();
    startAt('/products/catalog?q=floor');
    show(<Catalog canManage />);
    expect(await screen.findByText('You are not registered to sell this')).toBeInTheDocument();
  });

  it('a product that was hidden meanwhile is not in the catalog any more', async () => {
    await startBackend(OWNER, ({ path }) =>
      path === 'catalog/products/basmati' ? Response.json({}, { status: 404 }) : undefined
    );
    startAt('/products/catalog?add=basmati');
    show(<Catalog canManage />);
    expect(await screen.findByText(/not in the catalog any more/)).toBeInTheDocument();
  });

  it('only looks without the permission to add', async () => {
    await startBackend();
    startAt('/products/catalog');
    show(<Catalog canManage={false} />);
    expect((await table()).queryByRole('button', { name: /^Add/ })).toBeNull();
  });
});
