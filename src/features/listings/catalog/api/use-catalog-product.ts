'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { catalogKeys } from '../../shared/api/keys';

/** GET /catalog/products/{id}: 404 when it is hidden or not in the vendor's groups. */
export function useCatalogProduct(id: string) {
  return useQuery({
    queryKey: catalogKeys.product(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/products/{product}', { params: { path: { product: id } } })
        )
      ).data
  });
}
