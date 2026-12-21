import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { MOCK_PASSWORD, resetMockState } from '@/lib/auth/adapters/mock-store';
import { forwardToBackend } from './forward-to-backend';

const laravel = { AUTH_MODE: 'laravel', VENDOR_API_URL: 'http://backend.test' };
const withSession = (
  init: RequestInit = {},
  token = 'token-123',
  url = 'http://vendor.test/api/backend/vendor/v1/access/staff?page=2'
) =>
  new Request(url, {
    ...init,
    headers: { cookie: `other=1; qc_vnd_at=${token}`, ...init.headers }
  });

describe('forwardToBackend (laravel)', () => {
  it('without a session cookie returns 401 problem+json and does not call the backend', async () => {
    const fetch = vi.fn();
    const res = await forwardToBackend(
      new Request('http://vendor.test/api/backend/vendor/v1/access/staff'),
      ['vendor', 'v1', 'access', 'staff'],
      { env: laravel, fetch }
    );
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('forwards to VENDOR_API_URL/vendor/v1 with the Bearer token, query and request id', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ data: [] }, { headers: { 'x-request-id': 'req_up' } }));
    const res = await forwardToBackend(withSession(), ['vendor', 'v1', 'access', 'staff'], {
      env: laravel,
      fetch,
      requestId: 'req_abc'
    });
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe('http://backend.test/vendor/v1/access/staff?page=2');
    const headers = init.headers as Headers;
    expect(headers.get('authorization')).toBe('Bearer token-123');
    expect(headers.get('x-request-id')).toBe('req_abc');
    expect(headers.get('cookie')).toBeNull();
    expect(res.headers.get('x-request-id')).toBe('req_up');
  });

  it('passes the browser IP and device, not the IP a client made up (KAN-175)', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: [] }));
    await forwardToBackend(
      withSession({
        headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.7', 'user-agent': 'Firefox/133' }
      }),
      ['vendor', 'v1', 'access', 'staff'],
      { env: laravel, fetch }
    );
    const headers = fetch.mock.calls[0]![1].headers as Headers;
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(headers.get('user-agent')).toBe('Firefox/133');
  });

  it('only reaches the vendor/v1 group', async () => {
    const fetch = vi.fn();
    for (const path of [
      ['admin', 'v1', 'health'],
      ['vendor', 'v2', 'health'],
      ['vendor', 'v1'],
      ['vendor', 'v1', '..', 'x']
    ]) {
      expect((await forwardToBackend(withSession(), path, { env: laravel, fetch })).status).toBe(
        404
      );
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns 502 BACKEND_UNAVAILABLE when the backend cannot be reached', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('connect ECONNREFUSED'));
    const res = await forwardToBackend(withSession(), ['vendor', 'v1', 'access', 'staff'], {
      env: laravel,
      fetch
    });
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
  });
});

const tokenFor = async (phone: string) =>
  (await mockAuthAdapter.login(phone, MOCK_PASSWORD, false)).tokens.accessToken;

describe('forwardToBackend (mock backend)', () => {
  beforeEach(() => resetMockState());
  const mock = { AUTH_MODE: 'mock' };
  const call = async (token: string, path: string[], init: RequestInit = {}) =>
    forwardToBackend(
      withSession(
        { ...init, headers: { 'content-type': 'application/json', ...init.headers } },
        token,
        `http://vendor.test/api/backend/vendor/v1/${path.join('/')}`
      ),
      ['vendor', 'v1', ...path],
      { env: mock }
    );

  it('lists only the own vendor, owner first', async () => {
    const res = await call(await tokenFor('9845012101'), ['access', 'staff']);
    const body = await res.json();
    expect(body.data[0]).toMatchObject({ name: 'Ramesh Sharma', role: 'owner' });
    expect(body.meta.total).toBe(6);
  });

  it('another vendor id is 404, the owner is protected, a packer is 403', async () => {
    const owner = await tokenFor('9845012101');
    expect((await call(owner, ['access', 'staff', 'vu_7'])).status).toBe(404);
    const patch = await call(owner, ['access', 'staff', 'vu_1'], {
      method: 'PATCH',
      body: JSON.stringify({ name: 'X Y', phone: '9845012101', role: 'manager' })
    });
    expect((await patch.json()).code).toBe('VENDOR_OWNER_PROTECTED');
    const packer = await tokenFor('9731045520');
    expect((await call(packer, ['access', 'staff'])).status).toBe(403);
    const manager = await tokenFor('9845012102');
    const add = await call(manager, ['access', 'staff'], {
      method: 'POST',
      body: JSON.stringify({ name: 'New One', phone: '7000000001', role: 'packer' })
    });
    expect(add.status).toBe(403);
  });

  it('add: duplicate mobile is a field error; deactivate ends their sessions', async () => {
    const owner = await tokenFor('9845012101');
    const dup = await call(owner, ['access', 'staff'], {
      method: 'POST',
      body: JSON.stringify({ name: 'Dup', phone: '9731045520', role: 'packer' })
    });
    expect(dup.status).toBe(400);
    expect((await dup.json()).errors[0].field).toBe('phone');

    const vikas = await tokenFor('9731045520');
    const off = await call(owner, ['access', 'staff', 'vu_3', 'deactivate'], {
      method: 'POST',
      body: JSON.stringify({ reason: 'Left the job' })
    });
    expect((await off.json()).data.status).toBe('inactive');
    expect(await mockAuthAdapter.me(vikas)).toBeNull();
  });
});
