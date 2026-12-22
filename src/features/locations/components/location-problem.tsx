import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { LoadFailed } from '@/components/load-failed';
import { ApiError } from '@/lib/api/api-error';
import { LOCATIONS_PATH } from '../lib/paths';
import { LocationPageHeader } from './location-page-header';

/** Unknown, removed or another vendor's location look the same; anything else can be tried again. */
export function LocationProblem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (!(error instanceof ApiError && error.status === 404)) {
    return (
      <>
        <LocationPageHeader title='Location' />
        <LoadFailed what='this location' error={error} onRetry={onRetry} />
      </>
    );
  }
  return (
    <>
      <LocationPageHeader title='Location not found' crumb='Not found' />
      <p>It was removed, or the link is wrong.</p>
      <Link
        href={LOCATIONS_PATH}
        className={buttonVariants({ size: 'lg', className: 'self-start' })}
      >
        Back to locations
      </Link>
    </>
  );
}
