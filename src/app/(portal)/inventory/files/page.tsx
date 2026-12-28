import type { Metadata } from 'next';
import { Suspense } from 'react';
import { STOCK_FILES_PATH } from '@/features/inventory/shared/lib/paths';
import { FilesPage } from '@/features/inventory/stock-files/components/files-page';
import { can, INVENTORY_MANAGE, INVENTORY_VIEW, LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Stock files' };

// INV-W3.2 many numbers at once, with a CSV file.
export default async function StockFiles() {
  const user = await requirePermission(INVENTORY_VIEW, STOCK_FILES_PATH);
  return (
    <Suspense>
      <FilesPage
        canManage={can(user, INVENTORY_MANAGE)}
        canAddLocation={can(user, LOCATIONS_MANAGE)}
      />
    </Suspense>
  );
}
