'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from './keys';

/** GET /pricing/prices/{listing}/history, newest first. */
export function usePriceHistory(listingId: string) {
  return useInfiniteQuery({
    queryKey: priceKeys.history(listingId),
    queryFn: ({ pageParam: cursor }) =>
      unwrap(
        browserApi().GET('/pricing/prices/{listing}/history', {
          params: { path: { listing: listingId }, query: cursor ? { cursor } : {} }
        })
      ),
    initialPageParam: null as string | null,
    getNextPageParam: ({ meta }) => meta.next_cursor
  });
}
