import type { QueryClient } from '@tanstack/react-query';
import type { StockFile } from '../../types';
import { stockFileKeys } from '../../shared/api/keys';

/** Every step answers with the whole file: show it at once and refresh the list. */
export function applyFile(queryClient: QueryClient, file: StockFile) {
  for (const id of [file.id, file.number]) queryClient.setQueryData(stockFileKeys.one(id), file);
  void queryClient.invalidateQueries({ queryKey: stockFileKeys.lists });
}

/** A colleague was faster, or the worker went on: show where it stands now. */
export function reloadFile(queryClient: QueryClient, file: Pick<StockFile, 'id' | 'number'>) {
  for (const id of [file.id, file.number]) {
    void queryClient.invalidateQueries({ queryKey: stockFileKeys.one(id) });
  }
}
