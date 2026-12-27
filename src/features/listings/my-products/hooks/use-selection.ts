'use client';

import { useState } from 'react';
import type { Listing } from '../../types';

/** The ticked rows. Rows that left the page (removed, another tab) don't count any more. */
export function useSelection(listings: Listing[]) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  const selected = listings.filter(({ id }) => ids.has(id));
  return {
    selected,
    has: (id: string) => ids.has(id),
    toggle: (id: string, on: boolean) =>
      setIds((old) => new Set(on ? [...old, id] : [...old].filter((other) => other !== id))),
    toggleAll: (on: boolean) => setIds(new Set(on ? listings.map(({ id }) => id) : [])),
    clear: () => setIds(new Set())
  };
}

export type Selection = ReturnType<typeof useSelection>;
