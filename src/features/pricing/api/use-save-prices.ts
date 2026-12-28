'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshPrices } from './use-refresh-prices';

/** The most the backend takes in one save. */
export const MAX_PRICES = 100;

/** POST /pricing/prices: each price is saved on its own, so the answer can be half good. */
export function useSavePrices() {
  const refresh = useRefreshPrices();
  return useMutation({
    mutationFn: async (body: components['schemas']['SaveVendorPricesRequest']) =>
      (await unwrap(browserApi().POST('/pricing/prices', { body }))).data,
    // Before the answer is shown, so the rows have their new price and version by then.
    onSuccess: refresh
  });
}
