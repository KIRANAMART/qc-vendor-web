import { Button } from '@kiranamart/ui-web';
import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { formatDate } from '@/lib/format';
import { plural } from '../../shared/lib/names';
import { requestPath } from '../../shared/lib/paths';
import type { ProductRequest } from '../../types';
import { REJECT_REASON_LABELS } from '../lib/labels';
import { newSizesText } from '../lib/new-sizes';

const LINK = 'font-medium underline underline-offset-4';

/** What we say about the request now. */
export function RequestAnswer({
  request,
  justSent,
  tooLate,
  reloading,
  onReload
}: {
  request: ProductRequest;
  justSent: boolean;
  /** Our staff decided while the vendor took it back. */
  tooLate: boolean;
  reloading: boolean;
  onReload: () => void;
}) {
  const { status, decided_at, decision, product, reject_reason, message, next, listings } = request;
  if (tooLate) {
    return (
      <FormAlert tone='warning' className='flex flex-wrap items-center gap-x-3 gap-y-2'>
        <span>
          <strong>We have just decided on this request.</strong> It can&apos;t be taken back any
          more.
        </span>
        <Button variant='outline' size='sm' loading={reloading} onClick={onReload}>
          Reload
        </Button>
      </FormAlert>
    );
  }
  if (status === 'waiting') {
    return justSent ? (
      <FormAlert tone='success'>
        <strong>Thank you, we have your request.</strong> Our team checks it and we send you an SMS
        with the answer.
      </FormAlert>
    ) : null;
  }
  if (status === 'approved') {
    const places = new Set(listings.flatMap(({ location_id }) => location_id ?? [])).size;
    return (
      <FormAlert tone='success'>
        <strong>Approved on {formatDate(decided_at!)}.</strong>{' '}
        {decision === 'added_to_existing' ? (
          <>
            We already had this product as <strong>{product?.name}</strong>, so you sell it under
            that name. {newSizesText(request)}
          </>
        ) : (
          <>
            {product?.name} is in the catalog
            {listings.length > 0 &&
              ` and in your products${places > 0 ? ` at ${plural(places, 'location')}` : ''}`}
            .
          </>
        )}{' '}
        {listings.some((listing) => listing.status === 'to_finish') &&
          'It goes on sale when its price and stock are set. Setting them here opens soon.'}
      </FormAlert>
    );
  }
  const again = next && (
    <p>
      Sent again as{' '}
      <Link href={requestPath(next.number)} className={LINK}>
        {next.number}
      </Link>
    </p>
  );
  if (status === 'rejected') {
    return (
      <FormAlert tone='error'>
        <strong>
          Not approved on {formatDate(decided_at!)}
          {reject_reason && `: ${REJECT_REASON_LABELS[reject_reason]}`}.
        </strong>
        {message && <p>&quot;{message}&quot;</p>}
        {again}
      </FormAlert>
    );
  }
  return again ? <FormAlert tone='info'>{again}</FormAlert> : null;
}
