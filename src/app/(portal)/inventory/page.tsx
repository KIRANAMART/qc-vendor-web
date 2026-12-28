import type { Metadata } from 'next';
import { Suspense } from 'react';
import { STOCK_PATH } from '@/features/inventory/shared/lib/paths';
import { MyStock } from '@/features/inventory/stock/components/my-stock';
import {
  can,
  INVENTORY_MANAGE,
  INVENTORY_VIEW,
  LISTINGS_MANAGE,
  LOCATIONS_MANAGE
} from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Stock' };

// INV-W3.1 the vendor's own stock: owner and manager.
export default async function InventoryPage() {
  const user = await requirePermission(INVENTORY_VIEW, STOCK_PATH);
  return (
    <Suspense>
      <MyStock
        canManage={can(user, INVENTORY_MANAGE)}
        canAddProducts={can(user, LISTINGS_MANAGE)}
        canAddLocation={can(user, LOCATIONS_MANAGE)}
      />
    </Suspense>
  );
}
