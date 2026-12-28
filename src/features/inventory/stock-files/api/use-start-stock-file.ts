'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { StockFile } from '../../types';
import { applyFile, reloadFile } from './apply-file';

/** POST /inventory/stock-files/{id}/start: saves the good rows, or the rest after it broke off. */
export function useStartStockFile(target: StockFile) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (confirmLookAgain: boolean) =>
      (
        await unwrap(
          browserApi().POST('/inventory/stock-files/{stock_file}/start', {
            params: { path: { stock_file: target.id } },
            body: { confirm_look_again: confirmLookAgain }
          })
        )
      ).data,
    onSuccess: (file) => applyFile(queryClient, file),
    onError: () => reloadFile(queryClient, target)
  });
}
