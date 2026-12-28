import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NEW_STOCK_FILE_PATH } from '@/features/inventory/shared/lib/paths';
import { NewFilePage } from '@/features/inventory/stock-files/components/new-file-page';
import { can, INVENTORY_MANAGE, LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Upload a stock file' };

export default async function NewStockFile() {
  const user = await requirePermission(INVENTORY_MANAGE, NEW_STOCK_FILE_PATH);
  return (
    <Suspense>
      <NewFilePage canAddLocation={can(user, LOCATIONS_MANAGE)} />
    </Suspense>
  );
}
