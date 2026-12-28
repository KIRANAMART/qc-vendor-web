'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

export interface StockQuery {
  location_id?: string;
  /** One of our dark stores. */
  store_id?: string;
  listing_id?: string;
  status?: 'low' | 'out' | 'not_counted' | 'no_level';
  search?: string;
  category_id?: string;
  page?: number;
}

/** GET /inventory/stock: 20 rows, A to Z. The counts in meta are for the tabs. */
export function useStockList(query: StockQuery) {
  return useQuery({
    queryKey: stockKeys.list(query),
    queryFn: () => unwrap(browserApi().GET('/inventory/stock', { params: { query } })),
    placeholderData: keepPreviousData
  });
}
