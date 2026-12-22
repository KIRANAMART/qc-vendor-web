import { DetailList, type DetailRow } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { BUSINESS_TYPES } from '@/config/business-labels';
import type { Licence, OwnProfile } from '../types';
import { CheckedBadge } from './checked-badge';
import { LicenceValue } from './licence-value';

const licenceRow = (label: string, licence: Licence | null): DetailRow[] =>
  licence ? [[label, <LicenceValue key={label} licence={licence} />]] : [];

export function BusinessCard({ profile }: { profile: OwnProfile }) {
  const { business } = profile;
  return (
    <TitledCard title='Business details' action={<CheckedBadge />}>
      <DetailList
        rows={[
          ['Legal name', business.legal_name],
          ['Type', BUSINESS_TYPES[business.type]],
          ['Address', `${business.building_street}, ${business.area}, ${business.pincode}`],
          ['City', business.city?.name],
          ['GSTIN', business.gstin],
          ['PAN', business.pan],
          ...licenceRow('FSSAI', profile.fssai_licence),
          ...licenceRow('Drug licence', profile.drug_licence)
        ]}
      />
    </TitledCard>
  );
}
