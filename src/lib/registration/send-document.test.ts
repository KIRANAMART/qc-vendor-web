import { describe, expect, it, vi } from 'vitest';
import { MAX_FILE_BYTES } from './files';
import { openDocument } from './open-document';
import { sendDocument } from './send-document';

const env = { AUTH_MODE: 'laravel', VENDOR_API_URL: 'http://backend.test' };
const LINK = 'http://storage.test/bucket/key?signature=secret';

const upload = (body: BodyInit = '%PDF-1.4', type = 'application/pdf', cookie = 'qc_vnd_app=tok') =>
  new Request('http://vendor.test/api/registration/files?type=pan_card&name=pan.pdf', {
    method: 'POST',
    headers: { 'content-type': type, cookie },
    body
  });

function backend({ storage = 200, start = 201 } = {}) {
  return vi.fn(async (input: string | URL | Request, _init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('http://storage.test')) return new Response(null, { status: storage });
    if (url.endsWith('/complete')) return Response.json({ data: { id: 'doc_1' } }, { status: 201 });
    return start === 201
      ? Response.json(
          {
            data: { id: 'up_1', method: 'PUT', url: LINK, headers: { 'Content-Type': 'image/png' } }
          },
          { status: 201 }
        )
      : Response.json({ code: 'X' }, { status: start });
  });
}

describe('sendDocument', () => {
  it('asks for a link, sends the file to storage and lets the backend check it', async () => {
    const fetch = backend();
    const res = await sendDocument(upload(), { env, fetch });
    expect(res.status).toBe(201);
    const base = 'http://backend.test/vendor/v1/partners/application/uploads';
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      base,
      LINK,
      `${base}/up_1/complete`
    ]);
    const [, put] = fetch.mock.calls[1];
    expect(put?.method).toBe('PUT');
    // The applicant's token goes to our backend only, never to the storage.
    expect(put?.headers).toEqual({ 'Content-Type': 'image/png' });
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get('authorization')).toBe('Bearer tok');
  });

  it('refuses a wrong type or a too large file before calling anything', async () => {
    const fetch = backend();
    const word = await sendDocument(upload('x', 'application/msword'), { env, fetch });
    expect(await word.json()).toMatchObject({ code: 'DOCUMENT_TYPE_NOT_ALLOWED' });
    const big = await sendDocument(upload(new Uint8Array(MAX_FILE_BYTES + 1)), { env, fetch });
    expect(await big.json()).toMatchObject({ code: 'DOCUMENT_TOO_LARGE' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('needs the registration session; a portal login does not count', async () => {
    const fetch = backend();
    const res = await sendDocument(upload('%PDF', 'application/pdf', 'qc_vnd_at=portal'), {
      env,
      fetch
    });
    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('answers 502 when the storage refuses, without logging the signed link', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetch = backend({ storage: 403 });
    const res = await sendDocument(upload(), { env, fetch });
    expect(res.status).toBe(502);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toContain('signature');
    log.mockRestore();
  });
});

const view = () =>
  new Request('http://vendor.test/api/registration/files/doc_1', {
    headers: { cookie: 'qc_vnd_app=tok' }
  });

describe('openDocument', () => {
  it('sends the tab to a fresh link', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: { url: LINK } }));
    const res = await openDocument(view(), 'doc_1', { env, fetch });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(LINK);
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  });

  it('asks for the number again when the session ended', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({}, { status: 401 }));
    const res = await openDocument(view(), 'doc_1', { env, fetch });
    expect(res.headers.get('location')).toBe('/register?reason=ended');
  });
});
