'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from './keys';

/** GET /inventory/stock/{listing}/reserved: which orders hold the pieces. */
export const useReserved = (listing: string) =>
  useQuery({
    queryKey: stockKeys.reserved(listing),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/stock/{listing}/reserved', { params: { path: { listing } } })
        )
      ).data
  });
