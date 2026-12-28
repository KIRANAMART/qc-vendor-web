import type { Metadata } from 'next';
import { Suspense } from 'react';
import { stockFilePath } from '@/features/inventory/shared/lib/paths';
import { FilePage } from '@/features/inventory/stock-files/components/file-page';
import { can, INVENTORY_MANAGE, INVENTORY_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Stock file' };

/** By number (SF-000012) or id. */
export default async function StockFile({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const user = await requirePermission(INVENTORY_VIEW, stockFilePath(id));
  return (
    <Suspense>
      <FilePage id={id} canManage={can(user, INVENTORY_MANAGE)} />
    </Suspense>
  );
}
