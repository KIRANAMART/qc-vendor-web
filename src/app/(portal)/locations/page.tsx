import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Locations } from '@/features/locations/components/locations';
import { LOCATIONS_PATH } from '@/features/locations/lib/paths';
import { can, LOCATIONS_MANAGE, LOCATIONS_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Locations' };

// VND-W4.2 locations list and map: owner and manager; only the owner adds, edits and removes.
export default async function LocationsPage() {
  const user = await requirePermission(LOCATIONS_VIEW, LOCATIONS_PATH);
  return (
    <Suspense>
      <Locations canManage={can(user, LOCATIONS_MANAGE)} />
    </Suspense>
  );
}
