'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { listingKeys } from '../../shared/api/keys';
import type { ListingStatus } from '../../types';

export interface ListingQuery {
  location_id?: string;
  status?: ListingStatus;
  search?: string;
  category_id?: string;
  page?: number;
}

/** GET /catalog/listings: 20 rows, A to Z. The counts in meta are for the tabs. */
export function useListings(query: ListingQuery, enabled: boolean) {
  return useQuery({
    queryKey: listingKeys.list(query),
    queryFn: () => unwrap(browserApi().GET('/catalog/listings', { params: { query } })),
    placeholderData: keepPreviousData,
    enabled
  });
}
