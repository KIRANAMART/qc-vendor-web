import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyRequests } from '@/features/listings/requests/components/my-requests';
import { REQUESTS_PATH } from '@/features/listings/shared/lib/paths';
import { can, LISTINGS_MANAGE, LISTINGS_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'My requests' };

// CAT-W4.2 requests for products that are not in our catalog.
export default async function RequestsPage() {
  const user = await requirePermission(LISTINGS_VIEW, REQUESTS_PATH);
  return (
    <Suspense>
      <MyRequests canManage={can(user, LISTINGS_MANAGE)} />
    </Suspense>
  );
}
