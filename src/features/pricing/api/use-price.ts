'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { VendorPrice } from '../types';
import { priceKeys } from './keys';

/** One listing, for a panel that is opened by its address. Null = the vendor does not sell it. */
export function usePrice(listingId: string, known?: VendorPrice) {
  return useQuery({
    queryKey: priceKeys.one(listingId),
    queryFn: async () => {
      const query = { listing_id: listingId };
      const { data } = await unwrap(browserApi().GET('/pricing/prices', { params: { query } }));
      return data[0] ?? null;
    },
    placeholderData: known
  });
}
