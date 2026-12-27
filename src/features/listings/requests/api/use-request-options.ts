'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { requestKeys } from '../../shared/api/keys';
import type { RequestOptions } from '../../types';

/** GET /catalog/request-options: food types, storages, countries, units and limits of the form. */
export function useRequestOptions() {
  return useQuery({
    queryKey: requestKeys.options,
    queryFn: async () =>
      (await unwrap(browserApi().GET('/catalog/request-options'))).data as RequestOptions
  });
}
