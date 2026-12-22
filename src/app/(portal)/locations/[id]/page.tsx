import type { Metadata } from 'next';
import { LocationDetails } from '@/features/locations/components/location-details';
import { locationPath } from '@/features/locations/lib/paths';
import { can, LOCATIONS_MANAGE, LOCATIONS_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Location' };

// VND-W4.2 manager view: a location to read.
export default async function LocationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePermission(LOCATIONS_VIEW, locationPath(id));
  return <LocationDetails id={id} canManage={can(user, LOCATIONS_MANAGE)} />;
}
