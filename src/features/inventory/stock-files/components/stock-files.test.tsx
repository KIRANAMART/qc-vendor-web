import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DARK_STORE_OWNER, show, startBackend } from '@/features/listings/test-app';
import { currentAddress, goTo, startAt } from '@/features/listings/test-navigation';
import { ApiError } from '@/lib/api/api-error';
import { mockStockState } from '@/lib/api/mock-stock-store';
import { fileOf, stockOf, table, uploadStockFile } from '../../test-stock';
import { FilePage } from './file-page';
import { FilesPage } from './files-page';
import { NewFilePage } from './new-file-page';

const postFile = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/post-file', () => ({ postFile }));
vi.mock('next/navigation', () => import('@/features/listings/test-navigation'));

beforeEach(() => startAt('/inventory/files'));
afterEach(() => {
  vi.unstubAllGlobals();
  postFile.mockReset();
});

const press = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }));

describe('FilesPage (INV-W3.2)', () => {
  it('lists every file of the shop with its result', async () => {
    await startBackend();
    show(<FilesPage canManage canAddLocation />);
    const list = await table('Stock files');
    expect(await list.findByText('27 changes saved')).toBeInTheDocument();
    expect(list.getByText('Nothing was saved')).toBeInTheDocument();
    expect(list.getByRole('link', { name: /SF-000009/ })).toHaveAttribute(
      'href',
      '/inventory/files/SF-000009'
    );
  });

  it('says how many rows a download has before it starts', async () => {
    await startBackend();
    startAt('/inventory/files?panel=download');
    show(<FilesPage canManage canAddLocation />);
    const panel = within(await screen.findByRole('dialog', { name: 'Download list' }));
    // 32 at this location without the one we stopped.
    expect(await panel.findByText('30 rows')).toBeInTheDocument();
    fireEvent.click(panel.getByRole('radio', { name: 'Not counted yet' }));
    expect(await panel.findByText('2 rows')).toBeInTheDocument();
  });

  it('has no files for goods in our dark stores', async () => {
    await startBackend(DARK_STORE_OWNER);
    show(<FilesPage canManage canAddLocation />);
    expect(await screen.findByText('Our team counts your stock')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Upload a file' })).toBeNull();
  });
});

describe('NewFilePage', () => {
  const choose = async (text: string, name = 'stock.csv') =>
    fireEvent.change(await screen.findByLabelText('Choose a CSV file'), {
      target: { files: [new File([text], name, { type: 'text/csv' })] }
    });
  const page = () => show(<NewFilePage canAddLocation />);

  it('refuses a wrong file in the browser', async () => {
    await startBackend();
    page();
    await choose('sku,product\nPR-000102-1,Besan', 'products.csv');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "products.csv can't be used. The column stock is missing."
    );
    expect(screen.getByRole('button', { name: 'Check file' })).toBeDisabled();
    await choose('x', 'stock.xlsx');
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent("stock.xlsx can't be used.")
    );
    expect(postFile).not.toHaveBeenCalled();
  });

  it('never puts the numbers of one shop into another', async () => {
    await startBackend();
    page();
    await choose('sku,stock,location\nPR-000102-1,24,JP Nagar');
    expect(await screen.findByText('This file is for JP Nagar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check file' })).toBeDisabled();
    await press('Use JP Nagar');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Check file' })).toBeEnabled());
    expect(currentAddress()).toMatch(/location=loc_jpnagar/);
  });

  it('sends the file and goes on to the check', async () => {
    const backend = await startBackend();
    page();
    const csv = 'sku,stock\nPR-000102-1,24';
    const { id } = await uploadStockFile(backend, csv);
    postFile.mockResolvedValue(await fileOf(backend, id));
    await choose(csv);
    expect(await screen.findByText(/^1 row, /)).toBeInTheDocument();
    await press('Check file');
    await waitFor(() => expect(currentAddress()).toBe('/inventory/files/SF-000012'));
    expect(postFile.mock.calls[0][0]).toMatchObject({
      url: '/api/inventory/stock-files?location=loc_jayanagar&name=stock.csv',
      contentType: 'text/csv'
    });
  });

  it('keeps the file when the upload stops', async () => {
    await startBackend();
    page();
    postFile.mockRejectedValue(new ApiError(0));
    await choose('sku,stock\nPR-000102-1,24');
    await press('Check file');
    expect(await screen.findByRole('alert')).toHaveTextContent('The upload stopped.');
    expect(screen.getByText('stock.csv')).toBeInTheDocument();
  });
});

const CSV = [
  'sku,stock,stock_now,sold_out,low_at',
  'PR-000102-1,24,20,,', // up
  'PR-000102-2,1400,34,,', // up by a lot
  'PR-000121-1,6,60,,', // 8 are in orders
  'PR-000999-1,5,,,', // not sold here
  'PR-000119-1,16,16,,' // as it was
].join('\r\n');

describe('FilePage', () => {
  const open = async (csv: string) => {
    const backend = await startBackend();
    const { id } = await uploadStockFile(backend, csv);
    const { number } = await fileOf(backend, id);
    startAt(`/inventory/files/${number}`);
    const page = () => show(<FilePage id={number} canManage />);
    return { backend, id, page };
  };

  it('starts with the problems, then saves the good rows after a tick', async () => {
    const { backend, page } = await open(CSV);
    page();
    const problems = await table('Rows with a problem');
    expect(await problems.findByText('8 are in open orders. Type 8 or more.')).toBeInTheDocument();
    expect(problems.getByText("You don't sell this at Jayanagar 4th Block")).toBeInTheDocument();

    act(() => goTo(screen.getByRole('link', { name: 'Look again1' }).getAttribute('href')!));
    const changes = await table('Changes');
    expect(await changes.findByText('1,366 more than now')).toBeInTheDocument();

    await press('Save 2 changes');
    const dialog = within(await screen.findByRole('dialog', { name: 'Save 2 changes?' }));
    expect(dialog.getByText('2 rows with a problem are left out.')).toBeInTheDocument();
    const save = dialog.getByRole('button', { name: 'Save 2 changes' });
    expect(save).toBeDisabled();
    fireEvent.click(dialog.getByRole('checkbox', { name: 'I looked at the 1 unusual number' }));
    fireEvent.click(save);
    await waitFor(() => expect(backend.writes[0]?.body).toEqual({ confirm_look_again: true }));
    expect(
      await screen.findByText('2 changes are saved, 2 rows were left out.', undefined, {
        timeout: 5000
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Result');
    expect(await stockOf(backend, 'PR-000102-2')).toMatchObject({ on_hand: 1400 });
    expect(await stockOf(backend, 'PR-000121-1')).toMatchObject({ on_hand: 60 });
  });

  it('checks again when the check is older than an hour', async () => {
    const { backend, id, page } = await open('sku,stock\nPR-000102-1,24');
    await fileOf(backend, id);
    const file = mockStockState().files.find((one) => one.id === id)!;
    file.checked_at = new Date(Date.now() - 61 * 60_000).toISOString();
    page();
    expect(await screen.findByText('This check is more than an hour old.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Save/ })).toBeNull();
    await press('Check again');
    expect(
      await screen.findByRole('button', { name: 'Save 1 change' }, { timeout: 5000 })
    ).toBeEnabled();
  });

  it('says when nothing can be saved', async () => {
    const { page } = await open('sku,stock\nPR-000999-1,5');
    page();
    expect(await screen.findByText('Nothing can be saved.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save 0 changes' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Choose another file' })).toBeInTheDocument();
  });

  it('goes on where the saving broke off', async () => {
    const { backend, id, page } = await open('sku,stock\nPR-000102-1,24\nPR-000102-2,30');
    await fileOf(backend, id);
    const file = mockStockState().files.find((one) => one.id === id)!;
    Object.assign(file, { status: 'failed', started_at: new Date().toISOString() });
    page();
    expect(await screen.findByText(/Saving broke off/)).toBeInTheDocument();
    await press('Save the other 2');
    expect(
      await screen.findByText(/^All 2 changes are saved/, undefined, { timeout: 5000 })
    ).toBeInTheDocument();
  });

  it('names who is first when another file is saved', async () => {
    const { backend, id, page } = await open('sku,stock\nPR-000102-1,24');
    await fileOf(backend, id);
    mockStockState().workMs = 60_000;
    Object.assign(
      mockStockState().files.find((one) => one.id === id)!,
      {
        status: 'saving',
        since: Date.now(),
        waits_for: { number: 'SF-000010', created_by_name: 'Sunita Sharma' }
      }
    );
    page();
    expect(await screen.findByText(/Sunita Sharma is saving SF-000010/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('says so when there is no such file', async () => {
    await startBackend();
    show(<FilePage id='SF-999999' canManage />);
    expect(await screen.findByText('No such file')).toBeInTheDocument();
  });
});
