'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from './keys';

export interface PriceQuery {
  location_id?: string;
  listing_id?: string;
  status?: 'no_price';
  search?: string;
  category_id?: string;
  page?: number;
}

/** GET /pricing/prices: 20 rows, A to Z. The counts in meta are for the tabs. */
export function usePriceList(query: PriceQuery) {
  return useQuery({
    queryKey: priceKeys.list(query),
    queryFn: () => unwrap(browserApi().GET('/pricing/prices', { params: { query } })),
    placeholderData: keepPreviousData
  });
}
