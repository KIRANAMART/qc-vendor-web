import { DetailList } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { formatPhone } from '@/lib/format';
import type { OwnProfile } from '../types';

export function OwnerCard({ owner }: { owner: NonNullable<OwnProfile['owner']> }) {
  return (
    <TitledCard title='Owner'>
      <DetailList
        rows={[
          ['Name', owner.name],
          ['Mobile', formatPhone(owner.phone)],
          ['Email', owner.email]
        ]}
      />
    </TitledCard>
  );
}
