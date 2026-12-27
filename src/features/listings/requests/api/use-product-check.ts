'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { catalogKeys } from '../../shared/api/keys';

/** GET /catalog/product-check: do we have it, something like it, or did this shop ask already? */
export function useProductCheck(search: string) {
  return useQuery({
    queryKey: catalogKeys.check(search),
    queryFn: async () =>
      (await unwrap(browserApi().GET('/catalog/product-check', { params: { query: { search } } })))
        .data,
    enabled: search !== ''
  });
}
