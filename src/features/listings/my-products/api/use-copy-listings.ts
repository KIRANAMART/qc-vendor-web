'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshListings } from '../../shared/api/use-refresh-listings';

/** POST /catalog/listings/copy: the same pack sizes at other locations, without price and stock. */
export function useCopyListings() {
  const refresh = useRefreshListings();
  return useMutation({
    mutationFn: async (body: { listing_ids: string[]; location_ids: string[] }) =>
      (await unwrap(browserApi().POST('/catalog/listings/copy', { body }))).data,
    onSettled: refresh
  });
}
