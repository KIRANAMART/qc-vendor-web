import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { InventoryPlaceholder } from '@/features/inventory/components/inventory-placeholder';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Inventory' };

export default async function InventoryPage() {
  await requirePermission('inventory.view', '/inventory');
  return (
    <>
      <PageHeader title='Inventory' />
      <InventoryPlaceholder />
    </>
  );
}
