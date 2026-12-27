// Sends one photo of a product request to our storage (KAN-377), through our server:
// src/lib/api/signed-upload.ts. The vendor's login is needed; the backend checks the permission.
import type { ForwardOptions } from '@/lib/api/forward-to-backend';
import { isMockPhotoUrl, mockPutPhoto } from '@/lib/api/mock-product-requests';
import { problem } from '@/lib/api/problem';
import { signedUpload } from '@/lib/api/signed-upload';
import { MAX_PHOTO_BYTES, isPhotoType, photoTooLargeText } from './photos';

export async function sendPhoto(req: Request, options: ForwardOptions = {}): Promise<Response> {
  const contentType = req.headers.get('content-type') ?? '';
  if (!isPhotoType(contentType)) {
    return problem(400, 'IMAGE_TYPE_NOT_ALLOWED', 'Send a JPG, PNG or WebP photo.');
  }
  return signedUpload(
    req,
    {
      uploads: ['vendor', 'v1', 'catalog', 'product-requests', 'uploads'],
      maxBytes: MAX_PHOTO_BYTES,
      tooLarge: (bytes) => problem(400, 'IMAGE_TOO_LARGE', photoTooLargeText(bytes)),
      describe: (size_bytes) => ({
        file_name: new URL(req.url).searchParams.get('name'),
        content_type: contentType,
        size_bytes
      }),
      mockPut: (url) => (isMockPhotoUrl(url) ? mockPutPhoto(url) : null)
    },
    options
  );
}
