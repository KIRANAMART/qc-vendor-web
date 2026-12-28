import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyPrices } from '@/features/pricing/components/my-prices';
import { PRICES_PATH } from '@/features/pricing/lib/paths';
import {
  can,
  LISTINGS_MANAGE,
  LOCATIONS_MANAGE,
  PRICES_MANAGE,
  PRICES_VIEW
} from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Prices' };

// PRC-W1.5 the vendor's own prices: owner and manager.
export default async function PricesPage() {
  const user = await requirePermission(PRICES_VIEW, PRICES_PATH);
  return (
    <Suspense>
      <MyPrices
        canManage={can(user, PRICES_MANAGE)}
        canAddProducts={can(user, LISTINGS_MANAGE)}
        canAddLocation={can(user, LOCATIONS_MANAGE)}
      />
    </Suspense>
  );
}
