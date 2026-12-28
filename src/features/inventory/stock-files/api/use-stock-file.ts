'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockFileKeys } from '../../shared/api/keys';
import { isWorking } from '../lib/file-state';

const POLL_MS = 3000;

/** GET /inventory/stock-files/{id or number}. Asks again while it is checked or saved. */
export const useStockFile = (id: string) =>
  useQuery({
    queryKey: stockFileKeys.one(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/stock-files/{stock_file}', {
            params: { path: { stock_file: id } }
          })
        )
      ).data,
    // A colleague may have gone on with it.
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data && isWorking(state.data) ? POLL_MS : false)
  });
