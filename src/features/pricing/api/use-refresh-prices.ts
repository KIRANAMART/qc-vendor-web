'use client';

import { useQueryClient } from '@tanstack/react-query';
import { listingKeys } from '@/features/listings/shared/api/keys';
import { priceKeys } from './keys';

/** After a save: a first price can put a product on sale, so Products is old, too. */
export function useRefreshPrices() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: priceKeys.all }),
      queryClient.invalidateQueries({ queryKey: listingKeys.all })
    ]);
}
