'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshListings } from '../../shared/api/use-refresh-listings';

/** POST /catalog/listings/resume: up to 100. The answer says which ones failed. */
export function useResumeListings() {
  const refresh = useRefreshListings();
  return useMutation({
    mutationFn: async (listing_ids: string[]) =>
      (await unwrap(browserApi().POST('/catalog/listings/resume', { body: { listing_ids } }))).data,
    onSettled: refresh
  });
}
