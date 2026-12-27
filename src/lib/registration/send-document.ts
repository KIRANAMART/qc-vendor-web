// Sends one KYC file to the private bucket (KAN-320), through our server: src/lib/api/signed-upload.ts.
import type { ForwardOptions } from '@/lib/api/forward-to-backend';
import { isMockUrl, mockPutFile } from '@/lib/api/mock-registration';
import { problem } from '@/lib/api/problem';
import { signedUpload } from '@/lib/api/signed-upload';
import { MAX_FILE_BYTES, isFileType, tooLargeText } from './files';

export async function sendDocument(req: Request, options: ForwardOptions = {}): Promise<Response> {
  const query = new URL(req.url).searchParams;
  const contentType = req.headers.get('content-type') ?? '';
  if (!isFileType(contentType)) {
    return problem(400, 'DOCUMENT_TYPE_NOT_ALLOWED', 'Send a PDF, JPG or PNG.');
  }
  return signedUpload(
    req,
    {
      uploads: ['vendor', 'v1', 'partners', 'application', 'uploads'],
      maxBytes: MAX_FILE_BYTES,
      tooLarge: (bytes) => problem(400, 'DOCUMENT_TOO_LARGE', tooLargeText(bytes)),
      describe: (size_bytes) => ({
        type: query.get('type'),
        file_name: query.get('name'),
        content_type: contentType,
        size_bytes
      }),
      mockPut: (url, file) => (isMockUrl(url) ? mockPutFile(url, file) : null)
    },
    options
  );
}
