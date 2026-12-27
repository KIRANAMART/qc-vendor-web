'use client';

import { useQueryClient } from '@tanstack/react-query';
import { catalogKeys, listingKeys, requestKeys } from '../../shared/api/keys';

/** After sending or taking back: the lists, the open request, the tab counts, and the "asked already" check. */
export function useRefreshRequests() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [requestKeys.all, listingKeys.all, catalogKeys.all].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      )
    );
}
