'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

type Changes = Record<string, string | null>;

/** Search, filters, tab and page of a list live in the address, so Back and a shared link work. */
export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const hrefWith = (changes: Changes) => {
    const next = new URLSearchParams(params);
    // Another filter starts on page 1 again.
    if (!('page' in changes)) next.delete('page');
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    return next.size > 0 ? `${pathname}?${next}` : pathname;
  };

  const page = Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1);
  return {
    get: (name: string) => params.get(name) ?? '',
    page,
    /** For a change that is no filter, e.g. opening a panel. */
    keepPage: { page: page > 1 ? String(page) : null },
    hrefWith,
    /** Typing in a filter replaces the address; opening something adds one, so Back closes it. */
    replace: (changes: Changes) => router.replace(hrefWith(changes), { scroll: false }),
    push: (changes: Changes) => router.push(hrefWith(changes), { scroll: false })
  };
}

export type UrlState = ReturnType<typeof useUrlState>;
