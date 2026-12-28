'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { StockFile } from '../../types';
import { applyFile, reloadFile } from './apply-file';

/** POST /inventory/stock-files/{id}/cancel: only before it is saved. */
export function useCancelStockFile(target: StockFile) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/inventory/stock-files/{stock_file}/cancel', {
            params: { path: { stock_file: target.id } }
          })
        )
      ).data,
    onSuccess: (file) => applyFile(queryClient, file),
    onError: () => reloadFile(queryClient, target)
  });
}
