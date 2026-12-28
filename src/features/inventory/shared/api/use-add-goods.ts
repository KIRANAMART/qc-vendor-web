'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshStock } from './use-refresh-stock';

export interface NewGoods {
  pieces: number;
  /** Also take the sold out mark away. */
  sellAgain: boolean;
  /** The same one for every try, so goods are never added twice. */
  key: string;
}

/** POST /inventory/stock/{listing}/add: on top of what is there at that moment. */
export function useAddGoods(listing: string) {
  const refresh = useRefreshStock();
  return useMutation({
    mutationFn: async ({ pieces, sellAgain, key }: NewGoods) =>
      (
        await unwrap(
          browserApi().POST('/inventory/stock/{listing}/add', {
            params: { path: { listing } },
            body: { pieces, sell_again: sellAgain, idempotency_key: key }
          })
        )
      ).data,
    onSuccess: refresh
  });
}
