'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshPrices } from './use-refresh-prices';

/** POST /pricing/mrp-requests. Our staff check the photo and answer by SMS. */
export function useSendMrpRequest() {
  const refresh = useRefreshPrices();
  return useMutation({
    mutationFn: async (body: components['schemas']['SendMrpRequestRequest']) =>
      (await unwrap(browserApi().POST('/pricing/mrp-requests', { body }))).data,
    onSuccess: refresh
  });
}
