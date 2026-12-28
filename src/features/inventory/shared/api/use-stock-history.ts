'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from './keys';

/** GET /inventory/stock/{listing}/history, newest first. */
export function useStockHistory(listing: string, storeId: string) {
  return useInfiniteQuery({
    queryKey: stockKeys.history(listing, storeId),
    queryFn: ({ pageParam: cursor }) =>
      unwrap(
        browserApi().GET('/inventory/stock/{listing}/history', {
          params: {
            path: { listing },
            query: { ...(cursor && { cursor }), ...(storeId && { store_id: storeId }) }
          }
        })
      ),
    initialPageParam: null as string | null,
    getNextPageParam: ({ meta }) => meta.next_cursor
  });
}
