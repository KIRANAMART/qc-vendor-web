'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshRequests } from './use-refresh-requests';

/** POST /catalog/product-requests/{id}/take-back: only while it waits (409 else). */
export function useTakeBackRequest(id: string) {
  const refresh = useRefreshRequests();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/catalog/product-requests/{productRequest}/take-back', {
            params: { path: { productRequest: id } }
          })
        )
      ).data,
    onSuccess: refresh
  });
}
