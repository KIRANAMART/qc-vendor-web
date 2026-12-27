'use client';

import { Button, Input } from '@kiranamart/ui-web';
import { useState } from 'react';
import type { UrlState } from '../../shared/hooks/use-url-state';
import { CheckAnswer } from './check-answer';

/** The question is in the address (?q=), so Back returns to it from the catalog. */
export function ProductCheck({ url }: { url: UrlState }) {
  const search = url.get('q');
  const [text, setText] = useState(search);
  return (
    <div className='flex max-w-2xl flex-col gap-4'>
      <p>
        First let&apos;s check that we don&apos;t have it already. Type or scan the barcode, or type
        the name.
      </p>
      <form
        role='search'
        className='flex flex-col gap-2 sm:flex-row'
        onSubmit={(event) => {
          event.preventDefault();
          url.replace({ q: text.trim() || null });
        }}
      >
        <Input
          aria-label='Barcode or product name'
          placeholder='Barcode or product name'
          autoComplete='off'
          autoFocus
          maxLength={120}
          value={text}
          className='h-10'
          onChange={(event) => setText(event.target.value)}
        />
        <Button type='submit' size='lg' variant={search ? 'outline' : 'default'} className='h-10'>
          Check
        </Button>
      </form>
      {search && <CheckAnswer search={search} />}
    </div>
  );
}
