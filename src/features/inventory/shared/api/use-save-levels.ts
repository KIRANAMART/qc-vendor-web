'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshStock } from './use-refresh-stock';

/** The most the backend takes in one save. */
export const MAX_LEVELS = 100;

/** PUT /inventory/stock/levels: all of them or none. */
export function useSaveLevels() {
  const refresh = useRefreshStock();
  return useMutation({
    mutationFn: async (body: components['schemas']['SaveListingLevelsRequest']) =>
      (await unwrap(browserApi().PUT('/inventory/stock/levels', { body }))).data,
    onSuccess: refresh
  });
}
