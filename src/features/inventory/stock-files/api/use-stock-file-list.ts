'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockFileKeys } from '../../shared/api/keys';
import { isWorking } from '../lib/file-state';

const POLL_MS = 5000;

/** GET /inventory/stock-files: every file of the shop, newest first. */
export const useStockFileList = (page: number) =>
  useQuery({
    queryKey: stockFileKeys.list(page),
    queryFn: () =>
      unwrap(browserApi().GET('/inventory/stock-files', { params: { query: { page } } })),
    placeholderData: keepPreviousData,
    // A colleague may have gone on with one.
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data?.data.some(isWorking) ? POLL_MS : false)
  });
