import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { NOT_COUNTED_PATH } from '@/features/inventory/shared/lib/paths';
import { NO_PRICE_PATH } from '@/features/pricing/lib/paths';
import { plural } from '../../shared/lib/names';
import type { ListingStatus } from '../../types';

/** What a tab means, where the badge alone doesn't say what to do. */
export function TabNote({ status, count }: { status?: ListingStatus; count: number }) {
  if (count === 0) return null;
  if (status === 'stopped') {
    return (
      <FormAlert tone='warning'>
        <strong>We took {plural(count, 'product')} of yours off sale.</strong> You can&apos;t switch
        them on yourself. They come back when we allow them again. Questions? Contact partner
        support.
      </FormAlert>
    );
  }
  if (status === 'to_finish') {
    return (
      <FormAlert tone='info'>
        Customers can&apos;t see these yet. A product goes on sale by itself as soon as it has your
        price and stock.{' '}
        <Link
          href={NO_PRICE_PATH}
          className='text-primary font-medium underline underline-offset-4'
        >
          Set prices
        </Link>
        {' or '}
        <Link
          href={NOT_COUNTED_PATH}
          className='text-primary font-medium underline underline-offset-4'
        >
          count the stock
        </Link>
        .
      </FormAlert>
    );
  }
  return null;
}
