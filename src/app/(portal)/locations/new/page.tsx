import type { Metadata } from 'next';
import { LocationCreate } from '@/features/locations/components/location-create';
import { NEW_LOCATION_PATH } from '@/features/locations/lib/paths';
import { LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Add location' };

// VND-W4.2 add a location (owner only).
export default async function NewLocationPage() {
  await requirePermission(LOCATIONS_MANAGE, NEW_LOCATION_PATH);
  return <LocationCreate />;
}
