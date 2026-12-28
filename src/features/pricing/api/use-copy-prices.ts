'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshPrices } from './use-refresh-prices';

/** POST /pricing/prices/copy: only to locations that sell the same pack size already. */
export function useCopyPrices() {
  const refresh = useRefreshPrices();
  return useMutation({
    mutationFn: async (body: components['schemas']['CopyVendorPricesRequest']) =>
      (await unwrap(browserApi().POST('/pricing/prices/copy', { body }))).data,
    onSuccess: refresh
  });
}
