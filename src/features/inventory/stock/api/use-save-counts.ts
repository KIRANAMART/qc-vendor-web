'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshStock } from '../../shared/api/use-refresh-stock';

/** The most the backend takes in one save. */
export const MAX_COUNTS = 100;

/** POST /inventory/stock: each number is saved on its own, so the answer can be half good. */
export function useSaveCounts() {
  const refresh = useRefreshStock();
  return useMutation({
    mutationFn: async (body: components['schemas']['SaveVendorCountsRequest']) =>
      (await unwrap(browserApi().POST('/inventory/stock', { body }))).data,
    // Before the answer is shown, so the rows have the numbers of now by then.
    onSuccess: refresh
  });
}
