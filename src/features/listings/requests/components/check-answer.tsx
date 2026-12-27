'use client';

import { Skeleton, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { LoadFailed } from '@/components/load-failed';
import { FormAlert } from '@/features/auth/components/form-alert';
import { formatDayMonth } from '@/lib/format';
import { requestFormPath, requestPath } from '../../shared/lib/paths';
import { useProductCheck } from '../api/use-product-check';
import { CheckRowCard } from './check-row-card';
import { FoundProduct } from './found-product';

/** Do we have it, something like it, or did this shop ask for it already? */
export function CheckAnswer({ search }: { search: string }) {
  const { data, error, refetch } = useProductCheck(search);
  if (!data) {
    return error ? (
      <LoadFailed what='the answer' error={error} onRetry={() => void refetch()} />
    ) : (
      <div role='status' aria-label='Checking' className='flex flex-col gap-3'>
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-16 w-full' />
      </div>
    );
  }
  const { product, outside_group, similar, waiting_request } = data;
  const goOn = (label: string, main = true) => (
    <Link
      href={requestFormPath(search)}
      className={cn(
        buttonVariants({ size: 'lg', variant: main ? 'default' : 'outline' }),
        'sm:self-start'
      )}
    >
      {label}
    </Link>
  );

  if (product) {
    return (
      <>
        <FormAlert tone='success'>
          <strong>We already have it.</strong> Add it to your products, no request needed.
        </FormAlert>
        <FoundProduct product={product} main />
      </>
    );
  }
  if (outside_group) {
    return (
      <FormAlert tone='warning'>
        <strong>We have it in {outside_group}.</strong> Your shop is not registered for this group.
        To add it, contact partner support.
      </FormAlert>
    );
  }
  if (waiting_request) {
    const { name, number, sizes, sent_at } = waiting_request;
    return (
      <>
        <FormAlert tone='warning'>
          <strong>You already asked for this.</strong> {name} was sent on {formatDayMonth(sent_at)}{' '}
          and is waiting for approval.
        </FormAlert>
        <CheckRowCard title={name} text={[number, ...sizes].join(' · ')}>
          <Link
            href={requestPath(number)}
            className='text-primary font-medium underline underline-offset-4'
          >
            View
          </Link>
        </CheckRowCard>
        {goOn('It is a different product, continue', false)}
      </>
    );
  }
  if (similar.length > 0) {
    return (
      <>
        <h2 className='font-semibold'>Is it one of these?</h2>
        <ul className='flex flex-col gap-2'>
          {similar.map((found) => (
            <li key={found.id}>
              <FoundProduct product={found} />
            </li>
          ))}
        </ul>
        <p className='text-muted-foreground text-sm'>
          Same product, but your size is missing? Send a request and we add the size.
        </p>
        {goOn('None of these, continue')}
      </>
    );
  }
  return (
    <>
      <FormAlert tone='info'>
        <strong>We don&apos;t have this one yet.</strong> Fill in the details, it takes about 5
        minutes. Keep the pack next to you.
      </FormAlert>
      {goOn('Continue')}
    </>
  );
}
