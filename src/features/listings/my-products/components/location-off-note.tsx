import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { LOCATIONS_PATH } from '@/features/locations/lib/paths';
import type { OwnLocation } from '@/features/locations/types';

/** Products keep their own switch, but nothing sells while the location is off. */
export function LocationOffNote({ location }: { location: OwnLocation }) {
  if (location.status === 'open' || location.status === null) return null;
  return (
    <FormAlert tone='warning'>
      <strong>{location.name} is not taking orders.</strong> Customers don&apos;t see these products
      until you {location.status === 'setup' ? 'finish setting it up' : 'switch the location on'}.{' '}
      <Link href={LOCATIONS_PATH} className='font-medium underline underline-offset-4'>
        Go to Locations
      </Link>
    </FormAlert>
  );
}
