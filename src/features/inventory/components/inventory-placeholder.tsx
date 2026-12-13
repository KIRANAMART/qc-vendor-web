import { ComingSoonCard } from '@/components/coming-soon-card';
import { getModule } from '@/config/modules';

// Placeholder until the vendor inventory screens are built (stock list, update stock, prices).
export function InventoryPlaceholder() {
  const { icon, label } = getModule('inventory');
  return (
    <ComingSoonCard
      icon={icon}
      title={`${label} coming soon`}
      description='You will update stock and prices of your products here.'
    />
  );
}
