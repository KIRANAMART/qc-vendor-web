'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshListings } from '../../shared/api/use-refresh-listings';

/** POST /catalog/listings/{id}/resume: 409 while we stopped it ourselves. */
export function useResumeListing(id: string) {
  const refresh = useRefreshListings();
  return useMutation({
    mutationFn: () =>
      unwrap(
        browserApi().POST('/catalog/listings/{vendorListing}/resume', {
          params: { path: { vendorListing: id } }
        })
      ),
    // Also after a failure: the switch then shows what is true on the server.
    onSettled: refresh
  });
}
