'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { catalogKeys } from '../../shared/api/keys';

export interface CatalogQuery {
  search?: string;
  category_id?: string;
  brand_id?: string;
  show?: 'not_added' | 'added';
  page?: number;
}

/** GET /catalog/products: only what this vendor may sell, 20 rows, A to Z. */
export function useCatalogProducts(query: CatalogQuery) {
  return useQuery({
    queryKey: catalogKeys.products(query),
    queryFn: () => unwrap(browserApi().GET('/catalog/products', { params: { query } })),
    placeholderData: keepPreviousData
  });
}
