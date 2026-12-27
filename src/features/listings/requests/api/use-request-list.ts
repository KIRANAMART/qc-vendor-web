'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { requestKeys } from '../../shared/api/keys';
import type { RequestStatus } from '../../types';

export interface RequestQuery {
  status?: RequestStatus;
  search?: string;
  page?: number;
  per_page?: number;
}

/** GET /catalog/product-requests: all requests of the shop, newest first. */
export function useRequestList(query: RequestQuery) {
  return useQuery({
    queryKey: requestKeys.list(query),
    queryFn: () => unwrap(browserApi().GET('/catalog/product-requests', { params: { query } })),
    placeholderData: keepPreviousData
  });
}
