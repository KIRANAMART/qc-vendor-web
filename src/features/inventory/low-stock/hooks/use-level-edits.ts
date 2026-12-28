'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { plural } from '@/features/listings/shared/lib/names';
import { MAX_LEVELS, useSaveLevels } from '../../shared/api/use-save-levels';
import { readLevel } from '../../shared/schemas/whole-number';

/** Levels of many products, saved together: all of them or none. They stay during a search. */
export function useLevelEdits(onDone: () => void) {
  const save = useSaveLevels();
  const [texts, setTexts] = useState<Record<string, string>>({});
  const typed = Object.entries(texts).filter(([, text]) => text.trim() !== '');
  const problemOf = (id: string) => {
    const read = readLevel(texts[id] ?? '');
    return 'problem' in read ? read.problem : undefined;
  };
  const levels = typed.flatMap(([listing_id, text]) => {
    const read = readLevel(text);
    return 'problem' in read ? [] : [{ listing_id, low_at: read.value }];
  });
  const batch = levels.slice(0, MAX_LEVELS);

  const submit = async () => {
    try {
      await save.mutateAsync({ levels: batch });
      const sent = new Set(batch.map(({ listing_id }) => listing_id));
      setTexts((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !sent.has(id))));
      toast.success(`${plural(batch.length, 'level')} saved`);
      if (batch.length === levels.length) onDone();
    } catch {
      // Shown in the panel; everything typed stays.
    }
  };
  return {
    textOf: (id: string) => texts[id] ?? '',
    problemOf,
    type: (id: string, text: string) => setTexts((old) => ({ ...old, [id]: text })),
    count: batch.length,
    wrong: typed.length - levels.length,
    dirty: typed.length > 0,
    pending: save.isPending,
    error: save.error,
    submit
  };
}
