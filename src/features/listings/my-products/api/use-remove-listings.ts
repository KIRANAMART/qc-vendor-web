'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshListings } from '../../shared/api/use-refresh-listings';

/** POST /catalog/listings/remove: up to 100. Deletes them with price and stock; one with open orders stays and is in failed. */
export function useRemoveListings() {
  const refresh = useRefreshListings();
  return useMutation({
    mutationFn: async (listing_ids: string[]) =>
      (await unwrap(browserApi().POST('/catalog/listings/remove', { body: { listing_ids } }))).data,
    onSettled: refresh
  });
}
