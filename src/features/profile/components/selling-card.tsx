import { DetailList } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { DELIVERY_CHOICES, PRODUCT_GROUPS } from '@/config/business-labels';
import type { OwnProfile } from '../types';

/** "Grocery, fruits and vegetables, dairy" */
const inOneLine = (names: string[]) =>
  names.map((name, i) => (i === 0 ? name : name.toLowerCase())).join(', ');

export function SellingCard({
  sells,
  delivery_mode: mode
}: Pick<OwnProfile, 'sells' | 'delivery_mode'>) {
  const delivery = DELIVERY_CHOICES.find((choice) => choice.value === mode);
  return (
    <TitledCard title='What you sell and who delivers'>
      <DetailList
        rows={[
          ['You sell', inOneLine(sells.map((group) => PRODUCT_GROUPS[group]))],
          ['Delivery by', delivery?.label],
          ['Means', delivery?.description]
        ]}
      />
    </TitledCard>
  );
}
