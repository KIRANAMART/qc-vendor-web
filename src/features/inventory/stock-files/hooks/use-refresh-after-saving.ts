'use client';

import { useEffect, useRef } from 'react';
import { useRefreshStock } from '../../shared/api/use-refresh-stock';

/** The stock page is old once a file was saved. */
export function useRefreshAfterSaving(saving: boolean) {
  const refresh = useRefreshStock();
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !saving) void latest.current();
    was.current = saving;
  }, [saving]);
}
