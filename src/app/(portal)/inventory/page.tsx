import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { InventoryPlaceholder } from '@/features/inventory/components/inventory-placeholder';

export const metadata: Metadata = { title: 'Inventory' };

export default function InventoryPage() {
  return (
    <>
      <PageHeader title='Inventory' />
      <InventoryPlaceholder />
    </>
  );
}
