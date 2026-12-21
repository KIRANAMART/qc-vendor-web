import { describe, expect, it, vi } from 'vitest';
import { AuthError } from '../errors';
import { createLaravelAuthAdapter, toAuthError } from './laravel';

const profile = {
  id: 'vu_1',
  name: 'Ramesh Sharma',
  phone: '+919845012101',
  email: null,
  role: 'owner',
  status: 'active',
  last_login_at: null,
  permissions: ['staff.view', 'staff.manage'],
  vendor: { id: '01JVENDOR' }
};
const tokens = {
  token_type: 'Bearer',
  access_token: 'qcva_1',
  access_token_expires_at: '2026-12-21T10:15:00Z',
  refresh_token: 'qcvr_1',
  refresh_token_expires_at: '2027-01-20T10:00:00Z',
  user: profile
};
const problem = (status: number, body: object, headers: Record<string, string> = {}) =>
  Response.json(body, {
    status,
    headers: { 'content-type': 'application/problem+json', ...headers }
  });

describe('laravel vendor auth adapter', () => {
  it('logs in through /vendor/v1/auth/login and maps the profile', async () => {
    const fetch = vi.fn(async (req: Request) => {
      expect(req.url).toBe('http://localhost:8001/vendor/v1/auth/login');
      expect(await req.json()).toEqual({
        identifier: '9845012101',
        password: 'pw',
        remember: true
      });
      return Response.json({ data: tokens });
    });
    const result = await createLaravelAuthAdapter({ fetch }).login('9845012101', 'pw', true);
    expect(result.user).toEqual({
      id: 'vu_1',
      name: 'Ramesh Sharma',
      phone: '+919845012101',
      email: null,
      role: 'owner',
      permissions: ['staff.view', 'staff.manage'],
      vendorId: '01JVENDOR'
    });
    expect(result.tokens.accessExpiresAt).toBe(Date.parse('2026-12-21T10:15:00Z') / 1000);
  });

  it('turns problem+json into AuthError with code, retry and request id', async () => {
    const fetch = vi.fn(async () =>
      problem(
        423,
        { code: 'ACCOUNT_LOCKED', detail: 'Locked', request_id: 'req_1' },
        { 'retry-after': '840' }
      )
    );
    const error = await createLaravelAuthAdapter({ fetch })
      .login('9845012101', 'pw', false)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AuthError);
    expect(error).toMatchObject({ code: 'ACCOUNT_LOCKED', retryAfter: 840, requestId: 'req_1' });
  });

  it('reads Laravel field errors and maps unknown statuses', () => {
    const e = toAuthError(
      { code: 'VALIDATION_FAILED', errors: [{ field: 'password', message: 'Too weak' }] },
      new Response(null, { status: 400 })
    );
    expect(e.fields).toEqual({ password: 'Too weak' });
    expect(toAuthError({}, new Response(null, { status: 401 })).code).toBe('UNAUTHENTICATED');
    expect(toAuthError({}, new Response(null, { status: 500 })).code).toBe('SERVER_ERROR');
  });

  it('me() is null for an ended or blocked session; network failure is SERVER_ERROR', async () => {
    const ended = createLaravelAuthAdapter({ fetch: async () => problem(401, {}) });
    expect(await ended.me('x')).toBeNull();
    const paused = createLaravelAuthAdapter({
      fetch: async () => problem(403, { code: 'VENDOR_SUSPENDED' })
    });
    expect(await paused.me('x')).toBeNull();
    const down = createLaravelAuthAdapter({
      fetch: async () => {
        throw new TypeError('ECONNREFUSED');
      }
    });
    await expect(down.forgotPassword('9845012101')).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('reset sends the confirmation the backend asks for', async () => {
    const fetch = vi.fn(async (req: Request) => {
      expect(await req.json()).toEqual({
        token: 't',
        password: 'Kirana-2026x',
        password_confirmation: 'Kirana-2026x'
      });
      return new Response(null, { status: 204 });
    });
    await createLaravelAuthAdapter({ fetch }).resetPassword('t', 'Kirana-2026x');
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('passes the browser IP, device and request id to the backend (KAN-175)', async () => {
    const fetch = vi.fn(async (_req: Request) => new Response(null, { status: 202 }));
    await createLaravelAuthAdapter({
      fetch,
      forwardedHeaders: async () => ({
        'X-Forwarded-For': '203.0.113.7',
        'User-Agent': 'Firefox/133',
        'X-Request-Id': 'req_abc12345'
      })
    }).forgotPassword('9845012101');
    const sent = fetch.mock.calls[0]![0].headers;
    expect(sent.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(sent.get('user-agent')).toBe('Firefox/133');
    expect(sent.get('x-request-id')).toBe('req_abc12345');
  });
});
