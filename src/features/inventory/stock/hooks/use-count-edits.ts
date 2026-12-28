'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { plural } from '@/features/listings/shared/lib/names';
import type { FailedCount, StockItem } from '../../types';
import { MAX_COUNTS, useSaveCounts } from '../api/use-save-counts';
import { isUnusual, rowState, type CountEdit, type RowState } from '../lib/row-state';

export interface ChangedCount {
  item: StockItem;
  count: number;
}

/** With these the number itself is fine: the row was loaded again, so it can be sent once more. */
const AGAIN = new Set(['STOCK_CHANGED', 'STOCK_NEEDS_CONFIRMATION']);

/**
 * Numbers typed in the list, until they are saved. They stay while the vendor searches, changes the
 * tab or turns the page, so the count of a whole shelf goes up in one save.
 */
export function useCountEdits(loaded: StockItem[] | undefined) {
  const save = useSaveCounts();
  const [edits, setEdits] = useState<Record<string, CountEdit>>({});
  /** Every row that was on the screen, newest version: an edit may be on another page. */
  const [seen, setSeen] = useState<{ from?: StockItem[]; byId: Record<string, StockItem> }>({
    byId: {}
  });
  const [question, setQuestion] = useState<ChangedCount[] | null>(null);
  const [result, setResult] = useState<{ saved: number; failed: StockItem[] } | null>(null);
  if (loaded && loaded !== seen.from) {
    const rows = Object.fromEntries(loaded.map((item) => [item.listing_id, item]));
    setSeen({ from: loaded, byId: { ...seen.byId, ...rows } });
  }

  const states = Object.entries(edits).flatMap(([id, edit]) => {
    const item = seen.byId[id];
    const state = item && rowState(item, edit);
    return state && state.kind !== 'same' ? [{ item, state }] : [];
  });
  const wrong = states.filter(({ state }) => state.kind === 'wrong').map(({ item }) => item);
  const changed = states.flatMap(({ item, state }): ChangedCount[] =>
    state.kind === 'changed' ? [{ item, count: state.count }] : []
  );
  const batch = changed.slice(0, MAX_COUNTS);
  const unusual = batch.filter(({ item, count }) => isUnusual(item.on_hand, count));

  const send = async (counts: ChangedCount[], confirmed: boolean) => {
    setResult(null);
    try {
      const { done, failed } = await save.mutateAsync({
        counts: counts.map(({ item, count }) => ({
          listing_id: item.listing_id,
          on_hand: count,
          seen_on_hand: item.on_hand
        })),
        ...(confirmed && { confirm_unusual: true })
      });
      setQuestion(null);
      setEdits((old) => afterSave(old, done, failed));
      // The numbers of now, also for rows that are on another page.
      setSeen(({ from, byId }) => ({ from, byId: withNumbers(byId, counts, done, failed) }));
      if (failed.length === 0) toast.success(`${plural(done.length, 'number')} saved`);
      else {
        const ids = new Set(failed.map(({ listing_id }) => listing_id));
        setResult({
          saved: done.length,
          failed: counts.map(({ item }) => item).filter((item) => ids.has(item.listing_id))
        });
      }
    } catch {
      // Shown above the list; everything typed stays.
      setQuestion(null);
    }
  };

  return {
    /** The newest row we know, for a panel. */
    known: (id: string): StockItem | undefined => seen.byId[id],
    textOf: (id: string): string | undefined => edits[id]?.text,
    stateOf: (item: StockItem): RowState => rowState(item, edits[item.listing_id]),
    type: (id: string, text: string) => setEdits((old) => ({ ...old, [id]: { text } })),
    changed,
    wrong,
    dirty: states.length > 0,
    undoAll: () => {
      setEdits({});
      setResult(null);
      save.reset();
    },
    pending: save.isPending,
    error: save.error,
    /** What the last save did not take. */
    result,
    batchSize: batch.length,
    submit: () => (unusual.length > 0 ? setQuestion(unusual) : void send(batch, false)),
    /** Numbers far above the ones of now, asked once before they are sent. */
    question,
    confirm: () => void send(batch, true),
    closeQuestion: () => setQuestion(null)
  };
}

export type CountEdits = ReturnType<typeof useCountEdits>;

function afterSave(old: Record<string, CountEdit>, done: string[], failed: FailedCount[]) {
  const next = { ...old };
  for (const id of done) delete next[id];
  for (const { listing_id, code, message } of failed) {
    const edit = next[listing_id];
    if (edit) next[listing_id] = { ...edit, refused: { message, again: AGAIN.has(code) } };
  }
  return next;
}

function withNumbers(
  byId: Record<string, StockItem>,
  counts: ChangedCount[],
  done: string[],
  failed: FailedCount[]
) {
  const next = { ...byId };
  for (const { item, count } of counts) {
    const id = item.listing_id;
    if (done.includes(id)) next[id] = { ...next[id], on_hand: count };
  }
  for (const { listing_id: id, on_hand: onHand, reserved } of failed) {
    if (!next[id] || reserved === null) continue;
    next[id] = { ...next[id], on_hand: onHand, reserved };
  }
  return next;
}
