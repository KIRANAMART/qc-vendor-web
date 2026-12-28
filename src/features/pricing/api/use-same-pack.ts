'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { isSamePack } from '../lib/names';
import type { VendorPrice } from '../types';
import { priceKeys } from './keys';

/** The same pack size at every location that sells it. */
export function useSamePack(price: VendorPrice) {
  return useQuery({
    queryKey: priceKeys.same(price.listing_id),
    queryFn: async () => {
      const query = { search: price.product, per_page: 100 };
      const { data } = await unwrap(browserApi().GET('/pricing/prices', { params: { query } }));
      return data.filter((other) => isSamePack(other, price));
    }
  });
}
