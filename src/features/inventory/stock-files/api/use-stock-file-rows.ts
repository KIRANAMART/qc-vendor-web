'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { StockFile } from '../../types';
import { stockFileKeys } from '../../shared/api/keys';
import type { FileTab } from '../lib/file-tabs';

/** GET /inventory/stock-files/{id}/rows: 20 at a time. Another check or save makes them old. */
export function useStockFileRows(file: StockFile, show: FileTab, page: number) {
  const { id, status, checked_at: checkedAt } = file;
  return useQuery({
    queryKey: stockFileKeys.rows(id, { status, checkedAt, show, page }),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/stock-files/{stock_file}/rows', {
          params: { path: { stock_file: id }, query: { show, page } }
        })
      ),
    placeholderData: keepPreviousData
  });
}
