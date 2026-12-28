'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { failureText } from '@/lib/api/failure-text';
import type { StockItem } from '../../types';
import { useSaveLevels } from '../api/use-save-levels';
import { itemName } from '../lib/names';
import { readLevel } from '../schemas/whole-number';

export function useLevelForm(item: StockItem, onDone: () => void) {
  const save = useSaveLevels();
  const [text, setText] = useState(item.low_at === null ? '' : String(item.low_at));
  const [everywhere, setEverywhere] = useState(false);
  const read = readLevel(text);

  const submit = async () => {
    if ('problem' in read) return;
    try {
      await save.mutateAsync({
        levels: [{ listing_id: item.listing_id, low_at: read.value }],
        ...(everywhere && { all_locations: true })
      });
      toast.success(
        read.value === null
          ? `No low stock warning for ${itemName(item)}`
          : `${itemName(item)} is low at ${read.value}`
      );
      onDone();
    } catch {
      // Shown in the panel.
    }
  };
  return {
    text,
    setText,
    everywhere,
    setEverywhere,
    value: 'problem' in read ? undefined : read.value,
    problem: 'problem' in read ? read.problem : undefined,
    pending: save.isPending,
    failure: save.error ? `The level was not saved. ${failureText('save it', save.error)}` : null,
    submit
  };
}
