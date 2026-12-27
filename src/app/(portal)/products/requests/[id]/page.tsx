import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequestDetails } from '@/features/listings/requests/components/request-details';
import { requestPath } from '@/features/listings/shared/lib/paths';
import { can, LISTINGS_MANAGE, LISTINGS_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Request' };

// CAT-W4.2 one request and its answer. [id] is the number (NP-000224) or the id.
export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePermission(LISTINGS_VIEW, requestPath(id));
  return (
    <Suspense>
      <RequestDetails id={id} canManage={can(user, LISTINGS_MANAGE)} />
    </Suspense>
  );
}
