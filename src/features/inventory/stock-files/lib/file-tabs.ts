import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import type { StockFile } from '../../types';
import { countsOf, hasStarted } from './file-state';

/** Same names as `show` of the API. */
export type FileTab = 'problems' | 'look_again' | 'changes';

export const FILE_TAB_LABELS: Record<FileTab, string> = {
  problems: 'Problems',
  look_again: 'Look again',
  changes: 'All changes'
};

/** With the number of rows. Once it is saved there is nothing left to look at again. */
export function fileTabs(file: StockFile): { value: FileTab; count: number }[] {
  const { left_out: left, look_again: look, change, saved } = countsOf(file);
  return [
    { value: 'problems', count: left },
    ...(hasStarted(file) ? [] : [{ value: 'look_again' as const, count: look }]),
    { value: 'changes', count: change + saved }
  ];
}

/** Starts with the problems, when there are any. */
export function fileTabOf(url: UrlState, file: StockFile): FileTab {
  const asked = fileTabs(file).find(({ value }) => value === url.get('tab'));
  return asked?.value ?? (countsOf(file).left_out > 0 ? 'problems' : 'changes');
}
