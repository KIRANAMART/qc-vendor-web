'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffKeys } from './keys';

/** GET /access/staff/{id}: another vendor's id answers 404 (shown as "not found"). */
export function useVendorStaff(id: string) {
  return useQuery({
    queryKey: staffKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/access/staff/{vendorUser}', { params: { path: { vendorUser: id } } })
        )
      ).data
  });
}
