'use client';

import { Input } from '@kiranamart/ui-web';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const WAIT_MS = 300;

/** Searches 300 ms after typing; Enter (a barcode scanner sends it) searches at once. */
export function SearchBox({
  label,
  value,
  onSearch
}: {
  /** Placeholder and name for screen readers. */
  label: string;
  /** What is searched now, from the address. */
  value: string;
  onSearch: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The newest one: a filter may have changed while the timer ran.
  const latest = useRef(onSearch);
  useEffect(() => {
    latest.current = onSearch;
  });
  // "Clear filters" and the Back button change it from outside.
  if (value !== shown) {
    setShown(value);
    if (value !== text.trim()) setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (next: string, wait: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latest.current(next.trim()), wait);
  };
  return (
    <div className='relative min-w-0 flex-1'>
      <Search
        aria-hidden='true'
        className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2'
      />
      <Input
        type='search'
        aria-label={label}
        placeholder={label}
        autoComplete='off'
        maxLength={120}
        value={text}
        className='h-10 pl-9'
        onChange={(event) => {
          setText(event.target.value);
          search(event.target.value, WAIT_MS);
        }}
        onKeyDown={(event) => event.key === 'Enter' && search(text, 0)}
      />
    </div>
  );
}
