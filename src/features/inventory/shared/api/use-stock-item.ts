'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { StockItem } from '../../types';
import { stockKeys } from './keys';

/** One listing, for a panel that is opened by its address. Null = the vendor does not sell it. */
export function useStockItem(listingId: string, known?: StockItem) {
  return useQuery({
    queryKey: stockKeys.one(listingId),
    queryFn: async () => {
      const query = { listing_id: listingId };
      const { data } = await unwrap(browserApi().GET('/inventory/stock', { params: { query } }));
      return data[0] ?? null;
    },
    placeholderData: known
  });
}
