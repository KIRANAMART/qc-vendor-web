'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { NewRequestBody } from '../../types';
import { useRefreshRequests } from './use-refresh-requests';

/** POST /catalog/product-requests. The same photos twice give the same request, so a retry is safe. */
export function useSendRequest() {
  const refresh = useRefreshRequests();
  return useMutation({
    mutationFn: async (body: NewRequestBody) =>
      (await unwrap(browserApi().POST('/catalog/product-requests', { body }))).data,
    onSuccess: refresh
  });
}
