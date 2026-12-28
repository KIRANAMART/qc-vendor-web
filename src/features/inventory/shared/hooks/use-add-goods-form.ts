'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import type { StockItem } from '../../types';
import { useAddGoods } from '../api/use-add-goods';
import { useUndoGoods } from '../api/use-undo-goods';
import { itemName, pieces as format } from '../lib/names';
import { goodsSchema, readNumber } from '../schemas/whole-number';

/** Pressing the button again never adds twice: every try has the same key. */
export function useAddGoodsForm(item: StockItem, onDone: () => void) {
  const add = useAddGoods(item.listing_id);
  const undo = useUndoGoods();
  const [text, setText] = useState('');
  const [sellAgain, setSellAgain] = useState(true);
  const [tried, setTried] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [failure, setFailure] = useState<string | null>(null);
  const read = readNumber(goodsSchema, text);
  const soldOut = item.sold_out !== null;

  const takeBack = async (id: string) => {
    try {
      await undo.mutateAsync(id);
      toast(`The new goods of ${itemName(item)} are taken back`);
    } catch (error) {
      toast.error(failureText('take the goods back', error));
    }
  };
  const submit = async () => {
    setTried(true);
    if (read.problem !== undefined) return;
    setFailure(null);
    try {
      const { id, pieces } = await add.mutateAsync({
        pieces: read.value,
        sellAgain: soldOut && sellAgain,
        key
      });
      toast.success(`${format(pieces)} added to ${itemName(item)}`, {
        action: { label: 'Undo', onClick: () => void takeBack(id) }
      });
      onDone();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'IDEMPOTENCY_KEY_REUSED') {
        // The answer of an earlier try got lost, with another number.
        setKey(crypto.randomUUID());
        setFailure('Your first try was saved after all. Look at the stock before you add more.');
      } else {
        const field = error instanceof ApiError && Object.values(error.fieldErrors)[0]?.[0];
        setFailure(`The new goods were not saved. ${field || failureText('save them', error)}`);
      }
    }
  };
  return {
    text,
    setText,
    soldOut,
    sellAgain,
    setSellAgain,
    problem: tried || text.trim() !== '' ? read.problem : undefined,
    total: read.problem === undefined ? (item.on_hand ?? 0) + read.value : null,
    added: read.value,
    pending: add.isPending,
    failure,
    submit
  };
}
