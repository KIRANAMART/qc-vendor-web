'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshListings } from '../../shared/api/use-refresh-listings';

/** POST /catalog/listings: one per size and location; those that exist are skipped, never doubled. */
export function useAddListings() {
  const refresh = useRefreshListings();
  return useMutation({
    mutationFn: async (body: components['schemas']['AddListingsRequest']) =>
      (await unwrap(browserApi().POST('/catalog/listings', { body }))).meta,
    onSuccess: refresh
  });
}
