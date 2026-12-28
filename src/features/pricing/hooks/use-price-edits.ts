'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { plural } from '@/features/listings/shared/lib/names';
import { MAX_PRICES, useSavePrices } from '../api/use-save-prices';
import { isUnusual } from '../lib/price-math';
import { rowState, type PriceEdit, type RowState } from '../lib/row-state';
import type { FailedPrice, VendorPrice } from '../types';

export interface ChangedPrice {
  price: VendorPrice;
  paise: number;
}

/** With these the price itself is fine: the row was loaded again, so it can be sent once more. */
const AGAIN = new Set(['PRICE_VERSION_CONFLICT', 'PRICE_NEEDS_CONFIRMATION']);

/**
 * Prices typed in the list, until they are saved. They stay while the vendor searches, changes the
 * tab or turns the page, so prices of several pages go up in one save.
 */
export function usePriceEdits(loaded: VendorPrice[] | undefined) {
  const save = useSavePrices();
  const [edits, setEdits] = useState<Record<string, PriceEdit>>({});
  /** Every row that was on the screen, newest version: an edit may be on another page. */
  const [seen, setSeen] = useState<{ from?: VendorPrice[]; byId: Record<string, VendorPrice> }>({
    byId: {}
  });
  const [question, setQuestion] = useState<ChangedPrice[] | null>(null);
  const [result, setResult] = useState<{ saved: number; failed: VendorPrice[] } | null>(null);
  if (loaded && loaded !== seen.from) {
    const rows = Object.fromEntries(loaded.map((price) => [price.listing_id, price]));
    setSeen({ from: loaded, byId: { ...seen.byId, ...rows } });
  }

  const states = Object.entries(edits).flatMap(([id, edit]) => {
    const price = seen.byId[id];
    const state = price && rowState(price, edit);
    return state && state.kind !== 'same' ? [{ price, state }] : [];
  });
  const wrong = states.filter(({ state }) => state.kind === 'wrong').map(({ price }) => price);
  const changed = states.flatMap(({ price, state }): ChangedPrice[] =>
    state.kind === 'changed' ? [{ price, paise: state.paise }] : []
  );
  const batch = changed.slice(0, MAX_PRICES);
  const unusual = batch.filter(({ price, paise }) => isUnusual(price.price_paise, paise));

  const send = async (prices: ChangedPrice[], confirmed: boolean) => {
    setResult(null);
    try {
      const { done, failed } = await save.mutateAsync({
        prices: prices.map(({ price, paise }) => ({
          listing_id: price.listing_id,
          price_paise: paise,
          version: price.version
        })),
        ...(confirmed && { confirm_unusual: true })
      });
      setQuestion(null);
      setEdits((old) => afterSave(old, done, failed));
      if (failed.length === 0) toast.success(`${plural(done.length, 'price')} saved`);
      else {
        const ids = new Set(failed.map(({ listing_id }) => listing_id));
        setResult({
          saved: done.length,
          failed: prices.map(({ price }) => price).filter((price) => ids.has(price.listing_id))
        });
      }
    } catch {
      // Shown above the list; everything typed stays.
      setQuestion(null);
    }
  };

  return {
    /** The newest row we know, for a panel. */
    known: (id: string): VendorPrice | undefined => seen.byId[id],
    textOf: (id: string): string | undefined => edits[id]?.text,
    stateOf: (price: VendorPrice): RowState => rowState(price, edits[price.listing_id]),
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
    /** Prices far from the ones of now, asked once before they are sent. */
    question,
    confirm: () => void send(batch, true),
    closeQuestion: () => setQuestion(null)
  };
}

export type PriceEdits = ReturnType<typeof usePriceEdits>;

function afterSave(old: Record<string, PriceEdit>, done: string[], failed: FailedPrice[]) {
  const next = { ...old };
  for (const id of done) delete next[id];
  for (const { listing_id, code, message } of failed) {
    const edit = next[listing_id];
    if (edit) next[listing_id] = { ...edit, refused: { message, again: AGAIN.has(code) } };
  }
  return next;
}
