import { DetailList } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import type { OwnProfile } from '../types';
import { CheckedBadge } from './checked-badge';

export function BankCard({ bank }: { bank: NonNullable<OwnProfile['bank_account']> }) {
  return (
    <TitledCard title='Bank account' action={<CheckedBadge />}>
      <DetailList
        rows={[
          ['Name', bank.name],
          ['Account', bank.account_number],
          ['IFSC', bank.ifsc]
        ]}
      />
    </TitledCard>
  );
}
