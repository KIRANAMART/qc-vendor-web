'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshStock } from './use-refresh-stock';

/** POST /inventory/additions/{addition}/undo: for 15 minutes, as long as no order took the pieces. */
export function useUndoGoods() {
  const refresh = useRefreshStock();
  return useMutation({
    mutationFn: (addition: string) =>
      unwrap(
        browserApi().POST('/inventory/additions/{addition}/undo', {
          params: { path: { addition } }
        })
      ),
    onSettled: refresh
  });
}
