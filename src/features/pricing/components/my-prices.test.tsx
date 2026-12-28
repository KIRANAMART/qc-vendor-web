import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DARK_STORE_OWNER, OWNER, show, startBackend } from '@/features/listings/test-app';
import { currentAddress, startAt } from '@/features/listings/test-navigation';
import { problem } from '@/lib/api/problem';
import { MyPrices } from './my-prices';

vi.mock('next/navigation', () => import('@/features/listings/test-navigation'));

beforeEach(() => startAt('/prices'));
afterEach(() => vi.unstubAllGlobals());

const page = () => show(<MyPrices canManage canAddProducts canAddLocation />);
const table = async () => within(await screen.findByRole('table', { name: 'Prices' }));
const box = async (name: string) =>
  (await table()).findByRole('textbox', { name: `Your price for ${name}` });
const type = async (name: string, value: string) =>
  fireEvent.change(await box(name), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const inMenu = async (name: string, item: string) => {
  const actions = (await table()).getByRole('button', { name: `Actions for ${name}` });
  fireEvent.click(actions);
  fireEvent.click(await screen.findByRole('menuitem', { name: item }));
};

describe('MyPrices (PRC-W1.5)', () => {
  it('saves several prices in one go, in paise', async () => {
    const { writes } = await startBackend();
    startAt('/prices?q=besan');
    page();
    await type('Besan, 500 g', '60');
    await type('Besan, 1 kg', '110.50');
    expect((await table()).getByText('Was ₹62.00, now 3% off')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Unsaved changes' })).toHaveTextContent(
      '2 prices changed.'
    );
    press('Save 2 prices');
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull());
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({
      path: 'pricing/prices',
      body: {
        prices: [
          { price_paise: 6000, version: 1 },
          { price_paise: 11050, version: 1 }
        ]
      }
    });
    expect(await box('Besan, 1 kg')).toHaveValue('110.50');
    expect((await table()).getByText('6% off MRP')).toBeInTheDocument();
  });

  it('refuses a price above the MRP before anything is sent, and offers the request', async () => {
    const { writes } = await startBackend();
    startAt('/prices?q=besan');
    page();
    await type('Besan, 500 g', '63');
    expect((await table()).getByRole('alert')).toHaveTextContent('More than the MRP of ₹62.00.');
    expect(await box('Besan, 500 g')).toBeInvalid();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    fireEvent.click((await table()).getByRole('button', { name: 'My pack shows a higher MRP' }));
    expect(currentAddress()).toMatch(/^\/prices\?q=besan&mrp=/);
    expect(await screen.findByRole('dialog', { name: 'Ask for a new MRP' })).toBeInTheDocument();
    expect(writes).toEqual([]);
  });

  it('asks once for a price far from the one of now', async () => {
    const { writes } = await startBackend();
    startAt('/prices?q=besan');
    page();
    await type('Besan, 500 g', '30');
    await type('Besan, 1 kg', '110');
    press('Save 2 prices');
    const dialog = within(await screen.findByRole('dialog', { name: 'Is ₹30.00 right?' }));
    expect(dialog.getByText('The other price is fine.')).toBeInTheDocument();
    expect(writes).toEqual([]);
    fireEvent.click(dialog.getByRole('button', { name: 'Yes, save all 2' }));
    await waitFor(() => expect(writes[0]?.body).toMatchObject({ confirm_unusual: true }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('saves the good ones and keeps the other with its reason', async () => {
    let first: string | undefined;
    await startBackend(OWNER, ({ method, body }) => {
      if (method !== 'POST') return undefined;
      const { prices } = body as { prices: { listing_id: string }[] };
      first = prices[0].listing_id;
      const failed = [
        { listing_id: first, code: 'PRICE_ABOVE_MRP', message: 'More than the MRP of ₹55.00.' }
      ];
      return Response.json({ data: { done: [prices[1].listing_id], failed } });
    });
    startAt('/prices?q=besan');
    page();
    await type('Besan, 500 g', '60');
    await type('Besan, 1 kg', '110');
    press('Save 2 prices');
    expect(await screen.findByText('1 price saved, 1 was not.')).toBeInTheDocument();
    expect(await box('Besan, 500 g')).toHaveValue('60');
    expect((await table()).getByRole('alert')).toHaveTextContent('More than the MRP of ₹55.00.');
    // Another price can be tried.
    await type('Besan, 500 g', '55');
    expect(screen.getByRole('button', { name: 'Save 1 price' })).toBeEnabled();
  });

  it('keeps everything typed when nothing was saved', async () => {
    await startBackend(OWNER, ({ method }) =>
      method === 'POST' ? problem(503, 'DOWN', 'Down', { requestId: 'req-9' }) : undefined
    );
    startAt('/prices?q=besan');
    page();
    await type('Besan, 500 g', '60');
    press('Save 1 price');
    expect(await screen.findByText('Your prices were not saved.')).toBeInTheDocument();
    expect(screen.getByText(/req-9/)).toBeInTheDocument();
    expect(await box('Besan, 500 g')).toHaveValue('60');
    press('Undo all');
    expect(await box('Besan, 500 g')).toHaveValue('62.00');
    expect(screen.queryByText('Your prices were not saved.')).toBeNull();
  });

  it('keeps what is typed during a search, and leads back to a wrong one', async () => {
    await startBackend();
    startAt('/prices?q=besan');
    page();
    await type('Besan, 500 g', '99');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'maida' } });
    await box('Maida, 1 kg');
    fireEvent.click(await screen.findByRole('button', { name: 'Show Besan' }));
    expect(await box('Besan, 500 g')).toHaveValue('99');
    expect(screen.getByRole('button', { name: 'Show all products' })).toBeInTheDocument();
  });

  it('asks before another location throws the changes away', async () => {
    await startBackend();
    page();
    await type('Besan, 500 g', '60');
    fireEvent.click(screen.getByRole('combobox', { name: 'Location' }));
    const other = await screen.findByRole('option', { name: /JP Nagar/ });
    fireEvent.pointerDown(other, { pointerType: 'mouse' });
    fireEvent.mouseMove(other);
    fireEvent.click(other);
    const dialog = within(await screen.findByRole('dialog', { name: 'Discard changes?' }));
    expect(dialog.getByText('1 changed price will be lost.')).toBeInTheDocument();
    expect(currentAddress()).toBe('/prices');
    fireEvent.click(dialog.getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(currentAddress()).toMatch(/location=/));
    expect(await box('Besan, 500 g')).toHaveValue('62.00');
  });

  it('locks products that are sold at MRP only', async () => {
    await startBackend();
    startAt('/prices?q=toned');
    page();
    const list = await table();
    expect(list.getAllByText('Sold at MRP only')).toHaveLength(2);
    expect(list.queryByRole('textbox')).toBeNull();
  });

  it('shows what still needs a price', async () => {
    await startBackend();
    startAt('/prices?status=no_price');
    page();
    expect(await box('Turmeric Powder, 100 g')).toHaveValue('');
    expect((await table()).getByText('Not on sale without a price')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'No price1' })).toHaveAttribute('aria-current');
    await type('Turmeric Powder, 100 g', '34');
    expect((await table()).getByRole('alert')).toHaveTextContent(
      'The lowest price allowed is ₹34.20'
    );
    await type('Turmeric Powder, 100 g', '36');
    press('Save 1 price');
    expect(await screen.findByText('Every product has a price')).toBeInTheDocument();
  });

  it('copies a price to a location that sells it', async () => {
    const { writes } = await startBackend();
    startAt('/prices?q=atta');
    page();
    await box('Whole Wheat Atta, 5 kg');
    await inMenu('Whole Wheat Atta, 5 kg', 'Copy to other locations');
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(await dialog.findByRole('checkbox', { name: 'JP Nagar' }));
    expect(dialog.getByText('Now ₹245.00')).toBeInTheDocument();
    expect(dialog.getAllByText('Not sold there').length).toBeGreaterThan(0);
    fireEvent.click(dialog.getByRole('button', { name: 'Copy to 1 location' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(writes[0]).toMatchObject({ path: 'pricing/prices/copy' });
  });

  it('shows the history of one price', async () => {
    await startBackend();
    startAt('/prices?q=besan');
    page();
    await box('Besan, 1 kg');
    await inMenu('Besan, 1 kg', 'Price history');
    const panel = within(await screen.findByRole('dialog', { name: 'Price history' }));
    expect(await panel.findByText('First price ₹118.00')).toBeInTheDocument();
    expect(panel.getByText(/^Ramesh Sharma, 5 Dec 2026/)).toBeInTheDocument();
    fireEvent.click(panel.getAllByRole('button', { name: 'Close' })[0]);
    await waitFor(() => expect(currentAddress()).toBe('/prices?q=besan'));
  });

  it('needs a higher MRP and a photo for a request', async () => {
    const { writes } = await startBackend();
    startAt('/prices?q=besan');
    page();
    await box('Besan, 1 kg');
    await inMenu('Besan, 1 kg', 'Pack shows a higher MRP');
    const form = within(await screen.findByRole('form', { name: 'Ask for a new MRP' }));
    fireEvent.change(form.getByLabelText('MRP on the pack, ₹'), { target: { value: '110' } });
    fireEvent.click(form.getByRole('button', { name: 'Send request' }));
    expect(await form.findByText(/^Must be more than ₹118.00/)).toBeInTheDocument();
    expect(form.getByText('Add a photo, so we can check the MRP')).toBeInTheDocument();
    expect(writes).toEqual([]);
  });

  it('tells about a rejected request until it is closed', async () => {
    await startBackend();
    startAt('/prices?q=coffee');
    page();
    const text = 'We could not accept the new MRP for Instant Coffee, 100 g.';
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.getByText(/Please send a sharp photo/)).toBeInTheDocument();
    press(`Close: ${text}`);
    expect(screen.queryByText(text)).toBeNull();
  });

  it('has a state for nothing found and for an error', async () => {
    await startBackend(OWNER, ({ path }) =>
      path === 'pricing/prices' && currentAddress() === '/prices'
        ? problem(500, 'ERROR', 'Oops', { requestId: 'req-7' })
        : undefined
    );
    page();
    expect(await screen.findByText(/Couldn't load your prices.*req-7/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'dragon' } });
    expect(await screen.findByText('No products match')).toBeInTheDocument();
  });

  it('stock in our dark stores: no location, one price for the city', async () => {
    await startBackend(DARK_STORE_OWNER);
    page();
    expect(await screen.findByText(/one price counts for the whole city/)).toBeInTheDocument();
    await box('Onion, 1 kg');
    expect(screen.queryByRole('combobox', { name: 'Location' })).toBeNull();
  });

  it('only looks without the right to change', async () => {
    await startBackend();
    startAt('/prices?q=besan');
    show(<MyPrices canManage={false} canAddProducts={false} canAddLocation={false} />);
    const list = await table();
    expect(list.queryByRole('textbox')).toBeNull();
    expect((await list.findByText('1 kg · Hill Farm')).closest('tr')).toHaveTextContent('₹118');
  });
});
