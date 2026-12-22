'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { locationKeys } from './keys';

/** GET /partners/locations/{id}: another vendor's id answers 404 like an unknown one. */
export function useLocation(id: string) {
  return useQuery({
    queryKey: locationKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/partners/locations/{vendorLocation}', {
            params: { path: { vendorLocation: id } }
          })
        )
      ).data
  });
}
