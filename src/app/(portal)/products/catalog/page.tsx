import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Catalog } from '@/features/listings/catalog/components/catalog';
import { CATALOG_PATH } from '@/features/listings/shared/lib/paths';
import { can, LISTINGS_MANAGE, LISTINGS_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Add products' };

// CAT-W4.1 browse our catalog and add products.
export default async function CatalogPage() {
  const user = await requirePermission(LISTINGS_VIEW, CATALOG_PATH);
  return (
    <Suspense>
      <Catalog canManage={can(user, LISTINGS_MANAGE)} />
    </Suspense>
  );
}
