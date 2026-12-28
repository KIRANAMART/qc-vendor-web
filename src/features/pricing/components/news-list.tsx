'use client';

import { Button } from '@kiranamart/ui-web';
import { X } from 'lucide-react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { useDismissed } from '../hooks/use-dismissed';
import { newsOf } from '../lib/news';
import type { VendorPrice } from '../types';

const SHOWN = 3;

/** What changed without the vendor, for the products on this page. Closed ones stay closed. */
export function NewsList({
  prices,
  onAskMrp
}: {
  prices: VendorPrice[];
  /** Left out for those who may only look. */
  onAskMrp?: (listingId: string) => void;
}) {
  const dismissed = useDismissed();
  const news = prices
    .flatMap((price) => newsOf(price) ?? [])
    .filter(({ id }) => !dismissed.has(id))
    .slice(0, SHOWN);
  return news.map(({ id, tone, title, text, askAgain }) => (
    <FormAlert key={id} tone={tone} className='flex items-start gap-3'>
      <span className='flex-1'>
        <strong>{title}</strong> {text}{' '}
        {askAgain && onAskMrp && (
          <button
            type='button'
            className='cursor-pointer underline underline-offset-4'
            onClick={() => onAskMrp(askAgain)}
          >
            Ask again
          </button>
        )}
      </span>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={`Close: ${title}`}
        onClick={() => dismissed.close(id)}
      >
        <X aria-hidden='true' />
      </Button>
    </FormAlert>
  ));
}
