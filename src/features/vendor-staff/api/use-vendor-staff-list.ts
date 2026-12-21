'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffKeys, type StaffListParams } from './keys';

/** GET /access/staff: one server page of the vendor's own staff (owner first, then by name). */
export function useVendorStaffList(params: StaffListParams) {
  return useQuery({
    queryKey: staffKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/access/staff', {
          params: {
            query: {
              page: params.page,
              per_page: params.perPage,
              // The wireframe searches from 2 characters on.
              search: params.search.trim().length >= 2 ? params.search.trim() : undefined,
              role: params.role ?? undefined,
              status: params.status ?? undefined
            }
          }
        })
      ),
    // Keep the old page on screen (dimmed) while the next one loads.
    placeholderData: keepPreviousData
  });
}
