import { ComingSoonCard } from '@/components/coming-soon-card';
import { getModule } from '@/config/modules';

// Placeholder until the vendor orders screens are built (orders list, accept, pack, hand over).
export function OrdersPlaceholder() {
  const { icon, label } = getModule('orders');
  return (
    <ComingSoonCard
      icon={icon}
      title={`${label} coming soon`}
      description='You will see and manage the orders for your store here.'
    />
  );
}
