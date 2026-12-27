'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { catalogKeys } from './keys';

/** GET /catalog/brands. Without a search: the first 100 brands with products this vendor may sell. */
export function useBrands(search = '', enabled = true) {
  const text = search.trim();
  return useQuery({
    queryKey: catalogKeys.brands(text),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/brands', {
            params: {
              query: text ? { search: text, per_page: 6 } : { per_page: 100, with_products: true }
            }
          })
        )
      ).data,
    enabled,
    placeholderData: keepPreviousData
  });
}
