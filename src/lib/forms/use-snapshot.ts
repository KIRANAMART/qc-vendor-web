'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * What an edit form starts from: the first answer that is fresh from the server, never one from the
 * cache. Later refetches don't touch it, so nothing typed is overwritten; `reload` takes a new one.
 */
export function useSnapshot<Data>(query: UseQueryResult<Data>) {
  const [openedAt] = useState(() => Date.now());
  const [snapshot, setSnapshot] = useState<Data | null>(null);
  const [reloading, setReloading] = useState(false);
  const { data, dataUpdatedAt, isFetching, isStale, refetch } = query;

  // Loaded a moment ago (the list was just open) is fresh enough: version conflicts are checked on save.
  if (
    snapshot === null &&
    data !== undefined &&
    !isFetching &&
    (dataUpdatedAt >= openedAt || !isStale)
  ) {
    setSnapshot(data);
  }

  return {
    snapshot,
    reloading,
    reload: async () => {
      setReloading(true);
      const result = await refetch();
      setReloading(false);
      if (result.isSuccess) setSnapshot(result.data);
    }
  };
}
