import { beforeEach, describe, expect, it } from 'vitest';
import { mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { MOCK_PASSWORD, resetMockState } from '@/lib/auth/adapters/mock-store';
import { mockBackend } from './mock-backend';
import { resetMockCatalog } from './mock-catalog-store';
import { resetMockPartners } from './mock-partners-store';
import { mockPutPhoto } from './mock-product-requests';

const OWNER = '9845012101';
const PACKER = '9000000005';
const DARK = '9000000004';

beforeEach(() => {
  resetMockState();
  resetMockPartners();
  resetMockCatalog();
});

async function call(who: string, method: string, path: string, body?: object) {
  const { tokens } = await mockAuthAdapter.login(who, MOCK_PASSWORD, false);
  const request = new Request(`http://localhost/${path}`, {
    method,
    body: body && JSON.stringify(body)
  });
  const parts = ['catalog', ...path.split('?')[0].split('/')];
  const response = await mockBackend(request, parts, tokens.accessToken, 'r1');
  return { status: response.status, json: await response.json() };
}

async function photo(kind: string) {
  const file = { file_name: `${kind}.jpg`, content_type: 'image/jpeg', size_bytes: 900 };
  const { json } = await call(OWNER, 'POST', 'product-requests/uploads', file);
  mockPutPhoto(json.data.url);
  await call(OWNER, 'POST', `product-requests/uploads/${json.data.id}/complete`);
  return { kind, upload_id: json.data.id };
}
const newRequest = async () => ({
  name: 'Millet Flour',
  brand_name: 'Hill Farm',
  category_id: 'flours',
  sold_as: 'packed',
  food_type: 'veg',
  storage: 'room_temperature',
  shelf_life: 90,
  country_of_origin: 'in',
  sizes: [{ size: 500, unit: 'g', mrp_paise: 5500 }],
  photos: [await photo('front'), await photo('back')],
  location_ids: ['loc_jayanagar']
});

describe('mock catalog', () => {
  it('a packer sees nothing of it', async () => {
    expect((await call(PACKER, 'GET', 'listings')).status).toBe(403);
  });

  it('adds sizes at locations once, waiting for price and stock', async () => {
    const wanted = {
      product_id: 'basmati',
      pack_size_ids: ['basmati_1'],
      location_ids: ['loc_jayanagar', 'loc_jpnagar']
    };
    const first = await call(OWNER, 'POST', 'listings', wanted);
    expect(first.json.meta).toMatchObject({ added: 2, already_there: 0 });
    const again = await call(OWNER, 'POST', 'listings', wanted);
    expect(again.json.meta).toMatchObject({ added: 0, already_there: 2 });
    const { json } = await call(OWNER, 'GET', 'listings?search=basmati&location_id=loc_jpnagar');
    expect(json.data).toMatchObject([{ status: 'to_finish', price_paise: null }]);
  });

  it('refuses to remove a product with open orders, one by one', async () => {
    const { json: list } = await call(
      OWNER,
      'GET',
      'listings?search=toned&location_id=loc_jayanagar'
    );
    const ids = list.data.map(({ id }: { id: string }) => id);
    const { json } = await call(OWNER, 'POST', 'listings/remove', { listing_ids: ids });
    expect(json.data.done).toHaveLength(1);
    expect(json.data.failed).toMatchObject([{ code: 'LISTING_HAS_OPEN_ORDERS' }]);
  });

  it('has no location for stock in our dark stores', async () => {
    const wanted = { product_id: 'basmati', pack_size_ids: ['basmati_1'] };
    expect((await call(DARK, 'POST', 'listings', wanted)).json.meta.added).toBe(1);
    const { json } = await call(DARK, 'GET', 'listings?search=basmati');
    expect(json.data).toMatchObject([{ location_id: null }]);
  });

  it('takes a request, takes it back, and sends it again once', async () => {
    const sent = await call(OWNER, 'POST', 'product-requests', await newRequest());
    expect(sent.status).toBe(201);
    const { number, photos } = sent.json.data;
    expect(sent.json.data).toMatchObject({ status: 'waiting', can_send_again: false });

    const back = await call(OWNER, 'POST', `product-requests/${number}/take-back`);
    expect(back.json.data).toMatchObject({ status: 'withdrawn', can_send_again: true });
    expect((await call(OWNER, 'POST', `product-requests/${number}/take-back`)).json).toMatchObject({
      status: 409,
      code: 'PRODUCT_REQUEST_ALREADY_DECIDED'
    });

    const body = {
      ...(await newRequest()),
      photos: photos.map(({ id, kind }: { id: string; kind: string }) => ({ photo_id: id, kind }))
    };
    const again = await call(OWNER, 'POST', `product-requests/${number}/send-again`, body);
    expect(again.json.data.previous.number).toBe(number);
    const twice = await call(OWNER, 'POST', `product-requests/${number}/send-again`, body);
    expect(twice.json).toMatchObject({
      code: 'PRODUCT_REQUEST_ALREADY_SENT_AGAIN',
      next: { number: again.json.data.number }
    });
  });

  it("hides another shop's request", async () => {
    expect((await call(DARK, 'GET', 'product-requests/NP-000224')).status).toBe(404);
  });
});
