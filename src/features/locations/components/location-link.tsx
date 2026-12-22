import Link from 'next/link';
import { locationEditPath, locationPath } from '../lib/paths';
import type { OwnLocation } from '../types';

/** The name opens the form for the owner, the read-only page for a manager. */
export function LocationLink({
  location,
  canManage
}: {
  location: OwnLocation;
  canManage: boolean;
}) {
  return (
    <Link
      href={canManage ? locationEditPath(location.id) : locationPath(location.id)}
      className='font-semibold underline-offset-4 hover:underline'
    >
      {location.name}
    </Link>
  );
}
