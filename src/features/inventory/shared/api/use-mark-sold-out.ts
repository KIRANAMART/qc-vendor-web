'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshStock } from './use-refresh-stock';

/** POST /inventory/stock/{listing}/mark-sold-out: the number stays, customers can't buy it from now. */
export function useMarkSoldOut() {
  const refresh = useRefreshStock();
  return useMutation({
    mutationFn: (listing: string) =>
      unwrap(
        browserApi().POST('/inventory/stock/{listing}/mark-sold-out', {
          params: { path: { listing } }
        })
      ),
    // Also after a failure: the switch then shows what is true on the server.
    onSettled: refresh
  });
}
