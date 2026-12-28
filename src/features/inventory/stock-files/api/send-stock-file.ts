import { ApiError } from '@/lib/api/api-error';
import { postFile, type PostFileInput } from '@/lib/api/post-file';
import { renewSession } from '@/lib/api/renew-session';
import { STOCK_FILE_TYPE } from '@/lib/inventory/stock-files';
import type { StockFile } from '../../types';

/** One CSV, through our own route. The check starts right after it arrived. */
export async function sendStockFile({
  file,
  locationId,
  ...rest
}: Pick<PostFileInput, 'file' | 'signal' | 'onProgress'> & {
  locationId: string;
}): Promise<StockFile> {
  const query = new URLSearchParams({ location: locationId, name: file.name.slice(-150) });
  const send = () =>
    postFile<StockFile>({
      ...rest,
      file,
      url: `/api/inventory/stock-files?${query}`,
      contentType: STOCK_FILE_TYPE
    });
  try {
    return await send();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !(await renewSession()))
      throw error;
    return send();
  }
}
