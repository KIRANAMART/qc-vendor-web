// Sends one stock file to our storage (KAN-506), through our server: src/lib/api/signed-upload.ts.
// The check starts right after it, so the answer is the file with the status "checking".
import type { ForwardOptions } from '@/lib/api/forward-to-backend';
import { isMockStockFileUrl, mockPutStockFile } from '@/lib/api/mock-stock-files';
import { problem } from '@/lib/api/problem';
import { signedUpload } from '@/lib/api/signed-upload';
import { isCsvName, MAX_STOCK_FILE_BYTES, NOT_A_CSV, TOO_LARGE } from './stock-files';

const refuse = (message: string) =>
  problem(400, 'VALIDATION_FAILED', message, { errors: [{ field: 'file', message }] });

export async function sendStockFile(req: Request, options: ForwardOptions = {}): Promise<Response> {
  const query = new URL(req.url).searchParams;
  const fileName = query.get('name') ?? '';
  if (!isCsvName(fileName)) return refuse(NOT_A_CSV);
  return signedUpload(
    req,
    {
      uploads: ['vendor', 'v1', 'inventory', 'stock-files'],
      finish: 'check',
      maxBytes: MAX_STOCK_FILE_BYTES,
      tooLarge: () => refuse(TOO_LARGE),
      describe: (size_bytes) => ({
        location_id: query.get('location'),
        file_name: fileName,
        size_bytes
      }),
      mockPut: (url, file) => (isMockStockFileUrl(url) ? mockPutStockFile(url, file) : null)
    },
    options
  );
}
