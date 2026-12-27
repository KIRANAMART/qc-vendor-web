'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { requestKeys } from '../../shared/api/keys';

/** GET /catalog/product-requests/{id or NP-000224}: another vendor's request is a 404. */
export function useRequest(id: string) {
  return useQuery({
    queryKey: requestKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/product-requests/{productRequest}', {
            params: { path: { productRequest: id } }
          })
        )
      ).data
  });
}
