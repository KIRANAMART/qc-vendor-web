import { beforeEach, describe, expect, it } from 'vitest';
import { everyDay } from '@/features/locations/test-data';
import { mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { MOCK_PASSWORD, resetMockState } from '@/lib/auth/adapters/mock-store';
import { mockBackend } from './mock-backend';
import { resetMockPartners } from './mock-partners-store';

const OWNER = '9845012101';
const MANAGER = '9845012102';
const PACKER = '9731045520';
const NEW_VENDOR = '9000000003';

beforeEach(() => {
  resetMockState();
  resetMockPartners();
});

async function call(who: string, method: string, path: string, body?: object) {
  const { tokens } = await mockAuthAdapter.login(who, MOCK_PASSWORD, false);
  const request = new Request(`http://localhost/${path}`, {
    method,
    body: body && JSON.stringify(body)
  });
  const response = await mockBackend(
    request,
    ['partners', ...path.split('/')],
    tokens.accessToken,
    'r1'
  );
  return {
    status: response.status,
    json: response.status === 204 ? null : await response.json()
  };
}

const FORM = {
  name: 'Indiranagar',
  building_street: '40, 100 Feet Road',
  area: 'Indiranagar',
  pincode: '560038',
  landmark: null,
  latitude: 12.9719,
  longitude: 77.6412,
  contact_name: 'Anil Kumar',
  contact_phone: '+919000000003',
  radius_km: null,
  delivery_minutes: null,
  hours: null,
  closures: []
};

describe('mock /partners', () => {
  it('gives each role what the backend gives it', async () => {
    expect((await call(OWNER, 'GET', 'profile')).json.data.owner.name).toBe('Ramesh Sharma');
    expect((await call(MANAGER, 'GET', 'profile')).json.data).toMatchObject({
      owner: null,
      bank_account: null
    });
    expect((await call(PACKER, 'GET', 'profile')).status).toBe(403);
    expect((await call(MANAGER, 'POST', 'locations', FORM)).status).toBe(403);
    expect((await call(NEW_VENDOR, 'GET', 'locations/loc_jayanagar')).status).toBe(404);
  });

  it('address only, then complete, switch on, switch off, remove', async () => {
    const added = await call(NEW_VENDOR, 'POST', 'locations', FORM);
    expect(added).toMatchObject({ status: 201, json: { data: { status: 'setup', version: 1 } } });
    const path = `locations/${added.json.data.id}`;
    expect((await call(NEW_VENDOR, 'POST', `${path}/switch-on`)).json.code).toBe(
      'LOCATION_NOT_READY'
    );
    const complete = {
      ...FORM,
      radius_km: 3,
      delivery_minutes: 45,
      hours: everyDay('07:00', '22:00'),
      version: 1
    };
    expect((await call(NEW_VENDOR, 'PATCH', path, complete)).json.data).toMatchObject({
      status: 'closed',
      version: 2
    });
    expect((await call(NEW_VENDOR, 'PATCH', path, complete)).json.code).toBe(
      'LOCATION_VERSION_CONFLICT'
    );
    expect((await call(NEW_VENDOR, 'GET', 'profile')).json.data.setup.location_ready).toBe(true);
    expect((await call(NEW_VENDOR, 'POST', `${path}/switch-on`)).json.data).toMatchObject({
      status: 'open',
      switched: { by_me: true },
      version: 2
    });
    expect((await call(NEW_VENDOR, 'DELETE', path)).json.code).toBe('LOCATION_SWITCHED_ON');
    await call(NEW_VENDOR, 'POST', `${path}/switch-off`);
    expect((await call(NEW_VENDOR, 'DELETE', path)).status).toBe(204);
    expect((await call(NEW_VENDOR, 'GET', 'locations')).json).toEqual({
      data: [],
      meta: { limit: 20 }
    });
  });

  it('answers with field errors like the backend', async () => {
    const mysuru = { ...FORM, name: 'jp nagar', latitude: 12.2958, longitude: 76.6394 };
    const { status, json } = await call(OWNER, 'POST', 'locations', mysuru);
    expect(status).toBe(400);
    expect(json.errors.map(({ field }: { field: string }) => field)).toEqual(['latitude', 'name']);
  });
});
