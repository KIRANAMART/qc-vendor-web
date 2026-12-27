import { describe, expect, it, vi } from 'vitest';
import { MAX_PHOTO_BYTES } from './photos';
import { sendPhoto } from './send-photo';

const env = { AUTH_MODE: 'laravel', VENDOR_API_URL: 'http://backend.test' };
const LINK = 'http://storage.test/bucket/key?signature=secret';

const upload = (body: BodyInit = 'jpg', type = 'image/jpeg', cookie = 'qc_vnd_at=tok') =>
  new Request('http://vendor.test/api/catalog/photos?name=front.jpg', {
    method: 'POST',
    headers: { 'content-type': type, cookie },
    body
  });

const backend = () =>
  vi.fn(async (input: string | URL | Request, _init?: RequestInit) => {
    const url = String(input);
    if (url === LINK) return new Response(null);
    if (url.endsWith('/complete')) return Response.json({ data: { id: 'up_1' } });
    const data = {
      id: 'up_1',
      method: 'PUT',
      url: LINK,
      headers: { 'Content-Type': 'image/jpeg' }
    };
    return Response.json({ data }, { status: 201 });
  });

describe('sendPhoto', () => {
  it('asks for a link, sends the photo to storage and lets the backend check it', async () => {
    const fetch = backend();
    const res = await sendPhoto(upload(), { env, fetch });
    expect(await res.json()).toEqual({ data: { id: 'up_1' } });
    const base = 'http://backend.test/vendor/v1/catalog/product-requests/uploads';
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      base,
      LINK,
      `${base}/up_1/complete`
    ]);
    expect(await new Response(fetch.mock.calls[0][1]?.body).json()).toEqual({
      file_name: 'front.jpg',
      content_type: 'image/jpeg',
      size_bytes: 3
    });
    // The vendor's token goes to our backend only, never to the storage.
    expect(fetch.mock.calls[1][1]?.headers).toEqual({ 'Content-Type': 'image/jpeg' });
  });

  it('refuses a wrong type, a too large photo, and a visitor', async () => {
    const fetch = backend();
    const pdf = await sendPhoto(upload('x', 'application/pdf'), { env, fetch });
    expect(await pdf.json()).toMatchObject({ status: 400, code: 'IMAGE_TYPE_NOT_ALLOWED' });
    const big = await sendPhoto(upload(new Uint8Array(MAX_PHOTO_BYTES + 1)), { env, fetch });
    expect(await big.json()).toMatchObject({ status: 400, code: 'IMAGE_TOO_LARGE' });
    expect((await sendPhoto(upload('x', 'image/png', ''), { env, fetch })).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});
