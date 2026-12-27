import { ApiError } from '@/lib/api/api-error';
import { postFile, type PostFileInput } from '@/lib/api/post-file';
import { renewSession } from '@/lib/api/renew-session';
import type { UploadedPhoto } from '../../types';

/**
 * One photo, through our own route. The backend checks it and answers its id. The form is often open
 * for more than 15 minutes: then the session is renewed first, and the vendor notices nothing.
 */
export async function sendPhoto({
  file,
  ...rest
}: Pick<PostFileInput, 'file' | 'signal' | 'onProgress'>): Promise<UploadedPhoto> {
  const send = () =>
    postFile<UploadedPhoto>({
      ...rest,
      file,
      url: `/api/catalog/photos?${new URLSearchParams({ name: file.name.slice(-150) })}`,
      contentType: file.type
    });
  try {
    return await send();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !(await renewSession()))
      throw error;
    return send();
  }
}
