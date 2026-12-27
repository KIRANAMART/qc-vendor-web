import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostFileInput } from '@/lib/api/post-file';
import { ApiError } from '@/lib/api/api-error';
import { readDraft, writeDraft } from '@/lib/forms/draft';
import { OWNER, show, startBackend } from '../../test-app';
import { currentAddress, startAt, visitedAddresses } from '../../test-navigation';
import { draftName } from '../lib/draft';
import { testValues } from '../test-data';
import { MyRequests } from './my-requests';
import { RequestAgain } from './request-again';
import { RequestCreate } from './request-create';
import { RequestDetails } from './request-details';

vi.mock('next/navigation', () => import('../../test-navigation'));
const upload = vi.hoisted(() => vi.fn());
vi.mock('../api/send-photo', () => ({ sendPhoto: upload }));

const USER = 'u1';
const DRAFT = draftName(USER);

beforeEach(() => {
  let photo = 0;
  upload.mockReset();
  upload.mockImplementation(async ({ file }: PostFileInput) => ({
    id: `up_${++photo}`,
    file_name: (file as File).name,
    url: 'x',
    width: 900,
    height: 900
  }));
  URL.createObjectURL = () => 'blob:photo';
  URL.revokeObjectURL = () => {};
});
afterEach(() => vi.unstubAllGlobals());

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const pickPhoto = (title: string) =>
  fireEvent.change(document.querySelector(`input[data-photo="${title}"]`)!, {
    target: { files: [new File(['x'], 'photo.jpg', { type: 'image/jpeg' })] }
  });

describe('the check before a request', () => {
  const check = async (search: string) => {
    await startBackend();
    startAt('/products/requests/new');
    show(<RequestCreate userId={USER} canAddLocation />);
    fireEvent.change(await screen.findByLabelText('Barcode or product name'), {
      target: { value: search }
    });
    fireEvent.click(button('Check'));
  };

  it('we have it: add it instead', async () => {
    await check('basmati rice');
    expect(await screen.findByText('We already have it.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add Basmati Rice' })).toHaveAttribute(
      'href',
      '/products/catalog?add=basmati'
    );
    expect(screen.queryByRole('link', { name: /continue/i })).toBeNull();
  });

  it('something like it, or asked for already: the vendor decides', async () => {
    await check('oat drink');
    expect(await screen.findByText('Oat Biscuits')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'None of these, continue' })).toHaveAttribute(
      'href',
      '/products/requests/new?name=oat+drink'
    );
    type('Barcode or product name', 'ragi flour');
    fireEvent.click(button('Check'));
    expect(await screen.findByText('You already asked for this.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute(
      'href',
      '/products/requests/NP-000224'
    );
  });

  it('not found: the barcode goes into the form', async () => {
    await check('8901000000996');
    expect(await screen.findByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      '/products/requests/new?barcode=8901000000996'
    );
  });
});

describe('the request form', () => {
  const open = async (answer?: Parameters<typeof startBackend>[1]) => {
    const backend = await startBackend(OWNER, answer);
    startAt('/products/requests/new?name=Millet');
    show(<RequestCreate userId={USER} canAddLocation />);
    await screen.findByLabelText('Product name');
    return backend;
  };
  const openDraft = async (answer?: Parameters<typeof startBackend>[1]) => {
    const backend = await startBackend(OWNER, answer);
    writeDraft(
      DRAFT,
      testValues({ name: 'Millet Flour', location_ids: ['loc_jayanagar', 'loc_removed'] })
    );
    startAt('/products/requests/new');
    show(<RequestCreate userId={USER} canAddLocation />);
    await screen.findByText(/^You started this on/);
    return backend;
  };

  it('shows what is missing on every field, then takes the messages away again', async () => {
    const { writes } = await open();
    fireEvent.click(button('Send request'));
    expect(await screen.findAllByText('Add this photo')).toHaveLength(2);
    expect(screen.getByText('Pick a category', { selector: '[id$=error]' })).toBeInTheDocument();
    type('Brand', 'Hill Farm');
    await waitFor(() => expect(screen.queryByText(/Enter the brand/)).toBeNull());
    expect(writes).toEqual([]);
  });

  it('uploads photos at once; Send waits for them', async () => {
    await open();
    let finish = (_: unknown) => {};
    upload.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    pickPhoto('Front of the pack');
    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(button('Send request')).toBeDisabled();
    await act(async () => finish({ id: 'up_9', file_name: 'a.jpg', url: 'x' }));
    expect(await screen.findByText('Uploaded')).toBeInTheDocument();
    expect(button('Send request')).toBeEnabled();
    fireEvent.click(button('Remove Front of the pack'));
    expect(screen.queryByText('Uploaded')).toBeNull();
  });

  it('a broken upload can be tried again with the same photo', async () => {
    await open();
    upload.mockRejectedValueOnce(new ApiError(0));
    pickPhoto('Back with the label');
    expect(await screen.findByText(/The upload stopped/)).toBeInTheDocument();
    fireEvent.click(button('Try again: Back with the label'));
    expect(await screen.findByText('Uploaded')).toBeInTheDocument();
  });

  it('finds a category by its name', async () => {
    await open();
    const box = screen.getByRole('combobox', { name: 'Category' });
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: 'spic' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(box).toHaveValue('Atta and rice / Spices');
    fireEvent.change(box, { target: { value: 'xyz' } });
    expect(screen.getByText(/No category with this name/)).toBeInTheDocument();
  });

  it('loose items: no barcode, no label, no back photo', async () => {
    await open();
    fireEvent.click(screen.getByRole('radio', { name: /Loose/ }));
    expect(screen.queryByLabelText(/Barcode/)).toBeNull();
    expect(screen.queryByText('From the label')).toBeNull();
    expect(screen.queryByText('Back with the label')).toBeNull();
    expect(screen.getByLabelText('Usual price')).toBeInTheDocument();
  });

  it('goes on with the draft, sends it, and forgets it', async () => {
    const created = {
      data: { id: 'req_1', number: 'NP-001000' }
    };
    const { writes } = await openDraft(({ method }) =>
      method === 'POST' ? Response.json(created, { status: 201 }) : undefined
    );
    fireEvent.click(button('Send request'));
    await waitFor(() => expect(currentAddress()).toBe('/products/requests/NP-001000?sent=1'));
    expect(writes).toMatchObject([
      {
        path: 'catalog/product-requests',
        body: { name: 'Millet Flour', location_ids: ['loc_jayanagar'] }
      }
    ]);
    expect(readDraft(DRAFT, 7)).toBeNull();
  });

  it('starts over with an empty form', async () => {
    await openDraft();
    fireEvent.click(button('Start over'));
    expect(await screen.findByLabelText('Barcode or product name')).toHaveValue('');
    expect(readDraft(DRAFT, 7)).toBeNull();
  });

  it('puts the answer of the server on the field and links to a size we have', async () => {
    const message = 'We already have this barcode: Besan.';
    await openDraft(({ method }) =>
      method === 'POST'
        ? Response.json(
            {
              code: 'VALIDATION_FAILED',
              detail: message,
              errors: [{ field: 'sizes.0.barcode', message }],
              duplicates: [{ field: 'sizes.0.barcode', product_id: 'besan', name: 'Besan' }]
            },
            { status: 400 }
          )
        : undefined
    );
    fireEvent.click(button('Send request'));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'add Besan from the catalog' })).toHaveAttribute(
      'href',
      '/products/catalog?add=besan'
    );
  });

  it('keeps everything when sending fails, and can send again', async () => {
    let broken = true;
    const { writes } = await openDraft(({ method }) =>
      method === 'POST'
        ? broken
          ? Response.json({}, { status: 503 })
          : Response.json({ data: { number: 'NP-001000' } }, { status: 201 })
        : undefined
    );
    fireEvent.click(button('Send request'));
    expect(await screen.findByText(/Couldn't send it/)).toBeInTheDocument();
    expect(screen.getByLabelText('Product name')).toHaveValue('Millet Flour');
    broken = false;
    fireEvent.click(button('Send request'));
    await waitFor(() => expect(currentAddress()).toMatch('NP-001000'));
    expect(writes).toHaveLength(2);
  });

  it('asks before leaving, and keeps or deletes what was typed', async () => {
    await open();
    type('Brand', 'Hill');
    fireEvent.click(button('Cancel'));
    const dialog = within(await screen.findByRole('dialog', { name: 'Leave this request?' }));
    expect(readDraft<{ brand_name: string }>(DRAFT, 7)?.values.brand_name).toBe('Hill');
    fireEvent.click(dialog.getByRole('button', { name: 'Delete it' }));
    expect(currentAddress()).toBe('/products/requests');
    expect(readDraft(DRAFT, 7)).toBeNull();
  });
});

describe('send again', () => {
  it('starts with the old answers and the reason, and makes a new request', async () => {
    const { writes } = await startBackend();
    startAt('/products/requests/NP-000218/again');
    show(<RequestAgain id='NP-000218' />);
    expect(await screen.findByText(/Why we said no on 20 Dec/)).toBeInTheDocument();
    expect(screen.getByLabelText('Product name')).toHaveValue('Jeera rice mix');
    type(/Customer care/, '1800 000 000');
    fireEvent.click(button('Send again'));
    await waitFor(() => expect(currentAddress()).toMatch(/NP-001\d+\?sent=1$/));
    expect(writes[0].path).toBe('catalog/product-requests/NP-000218/send-again');
    expect(writes[0].body).toMatchObject({
      label: { care: '1800 000 000' },
      photos: [{ photo_id: expect.any(String) }, { photo_id: expect.any(String) }]
    });
    expect(localStorage).toHaveLength(0);
  });

  it('is closed for a request that is waiting', async () => {
    await startBackend();
    show(<RequestAgain id='NP-000224' />);
    expect(await screen.findByText("This request can't be sent again")).toBeInTheDocument();
  });
});

describe('one request', () => {
  const open = async (number: string, canManage = true, search = '') => {
    startAt(`/products/requests/${number}${search}`);
    show(<RequestDetails id={number} canManage={canManage} />);
    await screen.findByText('What you sent');
  };

  it('thanks right after sending and can be taken back', async () => {
    const { writes } = await startBackend();
    await open('NP-000224', true, '?sent=1');
    expect(screen.getByText('Thank you, we have your request.')).toBeInTheDocument();
    fireEvent.click(button('Take back'));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: 'Take back' }));
    await waitFor(() => expect(visitedAddresses()).toEqual(['/products/requests']));
    expect(writes).toHaveLength(1);
  });

  it('too late to take back: offers the answer', async () => {
    await startBackend(OWNER, ({ method }) =>
      method === 'POST'
        ? Response.json(
            { code: 'PRODUCT_REQUEST_ALREADY_DECIDED', detail: 'Too late.' },
            { status: 409 }
          )
        : undefined
    );
    await open('NP-000224');
    fireEvent.click(button('Take back'));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Take back' })
    );
    expect(await screen.findByText(/We have just decided/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take back' })).toBeNull();
    expect(button('Reload')).toBeInTheDocument();
  });

  it('approved into a product we had: says the name and what became of the sizes', async () => {
    await startBackend();
    await open('NP-000199');
    expect(screen.getByText(/We already had this product as/)).toHaveTextContent('Curd');
    expect(screen.getByText('In your products now')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my products' })).toBeInTheDocument();
  });

  it('rejected: send again only when it can be fixed, and only with the permission', async () => {
    await startBackend();
    await open('NP-000218');
    expect(screen.getByRole('link', { name: 'Fix and send again' })).toHaveAttribute(
      'href',
      '/products/requests/NP-000218/again'
    );
  });

  it.each([
    ['NP-000190', true],
    ['NP-000218', false]
  ])('%s with manage=%s has no send again', async (number, canManage) => {
    await startBackend();
    await open(number, canManage);
    expect(screen.queryByRole('link', { name: 'Fix and send again' })).toBeNull();
  });

  it('unknown number', async () => {
    await startBackend();
    show(<RequestDetails id='NP-000999' canManage />);
    expect(await screen.findByText('Request not found')).toBeInTheDocument();
  });
});

describe('MyRequests', () => {
  it('filters by status and offers to send again', async () => {
    await startBackend();
    startAt('/products/requests?status=rejected');
    show(<MyRequests canManage />);
    const list = within(await screen.findByRole('table', { name: 'Requests' }));
    expect(list.getAllByRole('rowheader')).toHaveLength(2);
    expect(list.getByRole('link', { name: 'Send Jeera rice mix again' })).toBeInTheDocument();
    expect(list.getByText("Can't be sold here")).toBeInTheDocument();
  });
});
