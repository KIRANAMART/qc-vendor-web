'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

export interface LowStockQuery {
  /** Left out: all locations. */
  location_id?: string;
  /** One of our dark stores. */
  store_id?: string;
  status?: 'out' | 'low';
  page?: number;
}

/** GET /inventory/low-stock: nothing to sell first, then the closest to empty. */
export function useLowStock(query: LowStockQuery) {
  return useQuery({
    queryKey: stockKeys.low(query),
    queryFn: () => unwrap(browserApi().GET('/inventory/low-stock', { params: { query } })),
    placeholderData: keepPreviousData
  });
}
