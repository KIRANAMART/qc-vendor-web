import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as details } from './details/route';
import { POST as search } from './search/route';

const getCurrentVendorUser = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/session', async (original) => ({
  ...(await original<typeof import('@/lib/auth/session')>()),
  getCurrentVendorUser
}));

const session = 'c56a4180-65aa-42ec-a945-5fd21dec0538';
const question = { query: '112 outer', near: { latitude: 12.97, longitude: 77.59 }, session };
const fetchFn = vi.fn<typeof fetch>();
let users = 0;
/** A new id every time: the limits count per user. */
const signIn = (...permissions: string[]) =>
  getCurrentVendorUser.mockResolvedValue({ id: `u${++users}`, permissions });
const post = (body: unknown, origin = 'http://vendor.test') =>
  new Request('http://vendor.test/api/places/x', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      Host: 'vendor.test',
      'X-Request-Id': 'r1'
    },
    body: JSON.stringify(body)
  });

beforeEach(() => {
  vi.stubEnv('MAP_PROVIDER', 'google');
  vi.stubEnv('GOOGLE_MAPS_BROWSER_KEY', 'b');
  vi.stubEnv('GOOGLE_MAPS_SERVER_KEY', 'server-secret');
  vi.stubGlobal('fetch', fetchFn);
  fetchFn.mockReset().mockImplementation(async () => Response.json({}));
  signIn('locations.manage');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('/api/places', () => {
  it('only for people who can add a location, from our own pages', async () => {
    expect((await search(post(question))).status).toBe(200);
    fetchFn.mockClear();
    expect((await search(post(question, 'http://evil.test'))).status).toBe(403);
    signIn('locations.view', 'locations.switch');
    expect((await search(post(question))).status).toBe(403);
    getCurrentVendorUser.mockResolvedValue(null);
    expect((await search(post(question))).status).toBe(401);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses input that could change the request to Google', async () => {
    const wrong = [
      search(post({ ...question, query: 'ab' })),
      search(post({ ...question, near: { latitude: 51, longitude: 0 } })),
      details(post({ id: '../x?key=1', session })),
      details(post({ id: 'p1', session: 'a&b' }))
    ];
    for (const answer of await Promise.all(wrong)) expect(answer.status).toBe(400);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('is off without the server key', async () => {
    vi.stubEnv('GOOGLE_MAPS_SERVER_KEY', '');
    expect((await search(post(question))).status).toBe(404);
  });

  it('stops one user who asks too often', async () => {
    const ask = () => details(post({ id: 'p1', session }));
    fetchFn.mockImplementation(async () => Response.json({ location: question.near }));
    for (let i = 0; i < 20; i += 1) expect((await ask()).status).toBe(200);
    const refused = await ask();
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
    signIn('locations.manage');
    expect((await ask()).status).toBe(200);
  });

  it('a problem at Google is a 502 with our own words; the reason goes to the log', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue();
    fetchFn.mockImplementation(async () =>
      Response.json({ error: { status: 'PERMISSION_DENIED' } }, { status: 403 })
    );
    const answer = await search(post(question));
    expect(answer.status).toBe(502);
    expect(await answer.json()).toMatchObject({ code: 'PLACES_UNAVAILABLE', request_id: 'r1' });
    expect(JSON.stringify(log.mock.calls)).toContain('PERMISSION_DENIED');
    expect(JSON.stringify(log.mock.calls)).not.toContain('server-secret');
  });
});
