import Link from 'next/link';
import { locationEditPath } from '../lib/paths';
import type { OwnLocation } from '../types';
import { LocationSwitch } from './location-switch';

/** The switch, or the way to it while hours or area are missing. */
export function OrdersControl({
  location,
  canManage
}: {
  location: OwnLocation;
  canManage: boolean;
}) {
  if (location.status !== 'setup') return <LocationSwitch location={location} />;
  return canManage ? (
    <Link
      href={locationEditPath(location.id)}
      aria-label={`Finish setup of ${location.name}`}
      className='text-primary font-semibold underline-offset-4 hover:underline'
    >
      Finish setup
    </Link>
  ) : (
    <span className='text-muted-foreground'>Not ready</span>
  );
}
