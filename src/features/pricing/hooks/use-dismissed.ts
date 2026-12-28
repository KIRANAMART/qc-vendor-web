'use client';

import { useState } from 'react';

const KEY = 'qc-vendor-price-news';
const KEPT = 100;

/** News that was closed on this device. They are only hints, so nothing breaks without storage. */
export function useDismissed() {
  const [closed, setClosed] = useState<string[] | null>(null);
  // Read when the rows are there, so never while the server renders.
  const list = () => closed ?? read();
  return {
    has: (id: string) => list().includes(id),
    close: (id: string) => {
      const next = [...list(), id].slice(-KEPT);
      setClosed(next);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Storage is off: it comes back after a reload.
      }
    }
  };
}

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
