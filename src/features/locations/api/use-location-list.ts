'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { locationKeys } from './keys';

/** GET /partners/locations: all of them, A to Z. meta.limit is how many a vendor may have. */
export function useLocationList() {
  return useQuery({
    queryKey: locationKeys.list,
    queryFn: () => unwrap(browserApi().GET('/partners/locations'))
  });
}
