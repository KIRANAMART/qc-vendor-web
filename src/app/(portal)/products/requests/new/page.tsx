import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequestCreate } from '@/features/listings/requests/components/request-create';
import { NEW_REQUEST_PATH } from '@/features/listings/shared/lib/paths';
import { can, LISTINGS_MANAGE, LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Request a new product' };

// CAT-W4.2 ask for a product that is not in our catalog.
export default async function NewRequestPage() {
  const user = await requirePermission(LISTINGS_MANAGE, NEW_REQUEST_PATH);
  return (
    <Suspense>
      <RequestCreate userId={user.id} canAddLocation={can(user, LOCATIONS_MANAGE)} />
    </Suspense>
  );
}
