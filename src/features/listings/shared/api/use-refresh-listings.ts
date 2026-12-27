'use client';

import { useQueryClient } from '@tanstack/react-query';
import { catalogKeys, listingKeys } from './keys';

/** After any change of what is sold: the list, and "You sell it" in the catalog. */
export function useRefreshListings() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: listingKeys.all }),
      queryClient.invalidateQueries({ queryKey: catalogKeys.all })
    ]);
}
