'use client';

import { useQueryClient } from '@tanstack/react-query';
import { listingKeys } from '@/features/listings/shared/api/keys';
import { stockKeys } from './keys';

/** After a change: a first number can put a product on sale, so Products is old, too. */
export function useRefreshStock() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: stockKeys.all }),
      queryClient.invalidateQueries({ queryKey: listingKeys.all })
    ]);
}
