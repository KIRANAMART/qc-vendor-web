import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyProducts } from '@/features/listings/my-products/components/my-products';
import { PRODUCTS_PATH } from '@/features/listings/shared/lib/paths';
import { can, LISTINGS_MANAGE, LISTINGS_VIEW, LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Products' };

// CAT-W4.1 what the vendor sells: owner and manager.
export default async function ProductsPage() {
  const user = await requirePermission(LISTINGS_VIEW, PRODUCTS_PATH);
  return (
    <Suspense>
      <MyProducts
        canManage={can(user, LISTINGS_MANAGE)}
        canAddLocation={can(user, LOCATIONS_MANAGE)}
      />
    </Suspense>
  );
}
