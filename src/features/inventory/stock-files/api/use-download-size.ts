'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

export interface DownloadChoice {
  location_id: string;
  category_id?: string;
  only?: 'low' | 'not_counted';
}

/** GET /inventory/stock/download-size: how many rows the file would have. */
export const useDownloadSize = (query: DownloadChoice) =>
  useQuery({
    queryKey: stockKeys.downloadSize(query),
    queryFn: async () =>
      (await unwrap(browserApi().GET('/inventory/stock/download-size', { params: { query } })))
        .data,
    placeholderData: keepPreviousData
  });
