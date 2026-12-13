import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { OrdersPlaceholder } from '@/features/orders/components/orders-placeholder';

export const metadata: Metadata = { title: 'Orders' };

export default function OrdersPage() {
  return (
    <>
      <PageHeader title='Orders' />
      <OrdersPlaceholder />
    </>
  );
}
