import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import { sendPhoto } from './send-photo';

const postFile = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/post-file', () => ({ postFile }));
afterEach(() => {
  vi.unstubAllGlobals();
  postFile.mockReset();
});

const input = {
  file: new File(['x'], 'front.jpg', { type: 'image/jpeg' }),
  signal: new AbortController().signal,
  onProgress: () => {}
};
const renewAnswers = (status: number) => {
  const renew = vi.fn(async () => new Response(null, { status }));
  vi.stubGlobal('fetch', renew);
  return renew;
};

describe('sendPhoto', () => {
  it('renews the session once and sends the same photo again', async () => {
    const renew = renewAnswers(204);
    postFile.mockRejectedValueOnce(new ApiError(401)).mockResolvedValueOnce({ id: 'p1' });
    expect(await sendPhoto(input)).toEqual({ id: 'p1' });
    expect(renew).toHaveBeenCalledTimes(1);
    expect(postFile).toHaveBeenCalledTimes(2);
  });

  it('gives up when the session is really over', async () => {
    renewAnswers(401);
    postFile.mockRejectedValue(new ApiError(401));
    await expect(sendPhoto(input)).rejects.toMatchObject({ status: 401 });
    expect(postFile).toHaveBeenCalledTimes(1);
  });

  it('leaves other errors alone', async () => {
    const renew = renewAnswers(204);
    postFile.mockRejectedValue(new ApiError(400));
    await expect(sendPhoto(input)).rejects.toMatchObject({ status: 400 });
    expect(renew).not.toHaveBeenCalled();
  });
});
