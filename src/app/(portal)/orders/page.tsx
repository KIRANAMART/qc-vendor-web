import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { OrdersPlaceholder } from '@/features/orders/components/orders-placeholder';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Orders' };

export default async function OrdersPage() {
  await requirePermission('orders.view', '/orders');
  return (
    <>
      <PageHeader title='Orders' />
      <OrdersPlaceholder />
    </>
  );
}
