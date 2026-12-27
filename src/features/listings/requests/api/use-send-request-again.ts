'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { AgainRequestBody } from '../../types';
import { useRefreshRequests } from './use-refresh-requests';

/** POST /catalog/product-requests/{id}/send-again: a new request that points to the old one. */
export function useSendRequestAgain(id: string) {
  const refresh = useRefreshRequests();
  return useMutation({
    mutationFn: async (body: AgainRequestBody) =>
      (
        await unwrap(
          browserApi().POST('/catalog/product-requests/{productRequest}/send-again', {
            params: { path: { productRequest: id } },
            body
          })
        )
      ).data,
    onSuccess: refresh
  });
}
