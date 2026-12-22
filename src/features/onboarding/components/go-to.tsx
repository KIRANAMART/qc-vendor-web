'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LoadingFrame } from './loading-frame';

/** This page does not fit the application's state: open the right one instead. */
export function GoTo({ path }: { path: string }) {
  const router = useRouter();
  useEffect(() => router.replace(path), [router, path]);
  return <LoadingFrame />;
}
