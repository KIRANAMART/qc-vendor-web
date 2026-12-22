import { describe, expect, it, vi } from 'vitest';
import { forwardToBackend, type ForwardOptions } from './forward-to-backend';

// KAN-320: which session a registration call uses, and what the browser can't call directly.
const env = { AUTH_MODE: 'laravel', VENDOR_API_URL: 'http://backend.test' };

async function call(method: string, path: string, cookie = '', options: ForwardOptions = {}) {
  const fetch = vi.fn().mockResolvedValue(Response.json({ data: {} }));
  const res = await forwardToBackend(
    new Request(`http://vendor.test/api/backend/vendor/v1/${path}`, {
      method,
      headers: { cookie }
    }),
    ['vendor', 'v1', ...path.split('/')],
    { env, fetch, ...options }
  );
  const headers = fetch.mock.calls[0]?.[1].headers as Headers | undefined;
  return { status: res.status, token: headers?.get('authorization') ?? null, fetch };
}

describe('forwardToBackend, vendor registration', () => {
  it('cities and "Send code" need no login and send no token', async () => {
    for (const [method, path] of [
      ['GET', 'stores/cities'],
      ['POST', 'partners/registration/otp/request']
    ]) {
      const { status, token } = await call(method, path, 'qc_vnd_at=portal; qc_vnd_app=applicant');
      expect([status, token]).toEqual([200, null]);
    }
  });

  it('the application uses only the registration session, the portal only its own', async () => {
    const both = 'qc_vnd_at=portal; qc_vnd_app=applicant';
    expect((await call('GET', 'partners/application', both)).token).toBe('Bearer applicant');
    expect((await call('GET', 'access/staff', both)).token).toBe('Bearer portal');
    expect((await call('GET', 'partners/application', 'qc_vnd_at=portal')).status).toBe(401);
    expect((await call('GET', 'access/staff', 'qc_vnd_app=applicant')).status).toBe(401);
  });

  it('the calls that answer with a token are not reachable from the browser', async () => {
    for (const path of ['partners/registration/otp/verify', 'partners/registration/logout']) {
      const { status, fetch } = await call('POST', path, 'qc_vnd_app=applicant');
      expect(status).toBe(404);
      expect(fetch).not.toHaveBeenCalled();
    }
    const ours = await call('POST', 'partners/registration/otp/verify', '', {
      registrationSession: true
    });
    expect(ours.status).toBe(200);
  });
});
