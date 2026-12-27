import { postFile, type PostFileInput } from '@/lib/api/post-file';
import type { UploadedPhoto } from '../../types';

/** One photo, through our own route. The backend checks it and answers its id. */
export const sendPhoto = ({
  file,
  ...rest
}: Pick<PostFileInput, 'file' | 'signal' | 'onProgress'>): Promise<UploadedPhoto> =>
  postFile<UploadedPhoto>({
    ...rest,
    file,
    url: `/api/catalog/photos?${new URLSearchParams({ name: file.name.slice(-150) })}`,
    contentType: file.type
  });
