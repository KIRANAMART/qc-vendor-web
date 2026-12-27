'use client';

import { Button, buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { PRODUCTS_PATH, sendAgainPath } from '../../shared/lib/paths';
import type { ProductRequest } from '../../types';
import { TakeBackDialog } from './take-back-dialog';

/** The next step, right under the answer. */
export function RequestAction({
  request,
  onTooLate
}: {
  request: ProductRequest;
  onTooLate: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const { status, can_send_again, number, listings } = request;
  if (status === 'waiting') {
    return (
      <>
        <Button
          variant='outline'
          size='lg'
          className='sm:self-start'
          onClick={() => setAsking(true)}
        >
          Take back
        </Button>
        {asking && (
          <TakeBackDialog
            request={request}
            onClose={() => setAsking(false)}
            onTooLate={() => {
              setAsking(false);
              onTooLate();
            }}
          />
        )}
      </>
    );
  }
  if (can_send_again) {
    return (
      <Link
        href={sendAgainPath(number)}
        className={buttonVariants({ size: 'lg', className: 'sm:self-start' })}
      >
        Fix and send again
      </Link>
    );
  }
  if (listings.length > 0) {
    return (
      <Link
        href={PRODUCTS_PATH}
        className={buttonVariants({ size: 'lg', className: 'sm:self-start' })}
      >
        Go to my products
      </Link>
    );
  }
  return null;
}
