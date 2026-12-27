import type { Metadata } from 'next';
import { RequestAgain } from '@/features/listings/requests/components/request-again';
import { sendAgainPath } from '@/features/listings/shared/lib/paths';
import { LISTINGS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Send it again' };

// CAT-W4.2 send a rejected or taken back request again.
export default async function RequestAgainPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission(LISTINGS_MANAGE, sendAgainPath(id));
  return <RequestAgain id={id} />;
}
