import { DetailList } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { formatPhone } from '@/lib/format';
import type { OwnProfile } from '../types';

export function ShopCard({ shop }: Pick<OwnProfile, 'shop'>) {
  return (
    <TitledCard title='Shop'>
      <DetailList
        rows={[
          ['Shop name', shop.name],
          ['Phone', formatPhone(shop.phone)],
          ['Email', shop.email]
        ]}
      />
      <p className='text-muted-foreground mt-3 text-xs'>
        Customers see the shop name. The phone and email are for our staff and riders.
      </p>
    </TitledCard>
  );
}
