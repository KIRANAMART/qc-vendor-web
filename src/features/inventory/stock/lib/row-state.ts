import type { StockItem } from '../../types';
import { pieces } from '../../shared/lib/names';
import { countSchema, readNumber } from '../../shared/schemas/whole-number';

/** What the vendor typed for one listing, and why the server refused it. */
export interface CountEdit {
  text: string;
  /** Set by the answer of a save; typing again takes it away. */
  refused?: { message: string; /** The same number can be sent again. */ again: boolean };
}

export type RowState =
  | { kind: 'same' }
  | { kind: 'changed'; count: number; note?: string }
  | { kind: 'wrong'; message: string };

/** More than this on top of the old number is mostly a digit too many. The backend asks too. */
const LARGE_INCREASE = 500;

export const inBox = (count: number | null) => (count === null ? '' : String(count));

export const isUnusual = (old: number | null, count: number) => count - (old ?? 0) > LARGE_INCREASE;

/** Undone by hand: an empty box or the old number counts as not changed. */
export function rowState(item: StockItem, edit: CountEdit | undefined): RowState {
  if (!edit || edit.text.trim() === '' || edit.text.trim() === inBox(item.on_hand)) {
    return { kind: 'same' };
  }
  const read = readNumber(countSchema, edit.text);
  if (read.problem !== undefined) return { kind: 'wrong', message: read.problem };
  if (read.value === item.on_hand) return { kind: 'same' };
  if (read.value < item.reserved) {
    const { reserved } = item;
    return {
      kind: 'wrong',
      message:
        reserved === 1
          ? '1 is in an open order, type 1 or more'
          : `${pieces(reserved)} are in open orders, type ${reserved} or more`
    };
  }
  if (edit.refused && !edit.refused.again) return { kind: 'wrong', message: edit.refused.message };
  return { kind: 'changed', count: read.value, note: edit.refused?.message };
}

/** The small line below the box; nothing while the number is as it was. */
export function rowText(item: StockItem, state: RowState): string | null {
  if (state.kind === 'wrong') return state.message;
  if (state.kind === 'same') return null;
  return item.on_hand === null ? 'First count' : `Was ${pieces(item.on_hand)}`;
}
