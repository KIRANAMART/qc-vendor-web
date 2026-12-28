import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LowStockPage } from '@/features/inventory/low-stock/components/low-stock-page';
import { LOW_STOCK_PATH } from '@/features/inventory/shared/lib/paths';
import { can, INVENTORY_MANAGE, INVENTORY_VIEW, LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Low stock' };

// INV-W3.3 what has to be bought next.
export default async function LowStock() {
  const user = await requirePermission(INVENTORY_VIEW, LOW_STOCK_PATH);
  return (
    <Suspense>
      <LowStockPage
        canManage={can(user, INVENTORY_MANAGE)}
        canAddLocation={can(user, LOCATIONS_MANAGE)}
      />
    </Suspense>
  );
}
