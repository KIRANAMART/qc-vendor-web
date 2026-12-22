'use client';

import { RadioCardsField } from '@/components/form/radio-cards-field';
import { ROLE_LABELS } from '../lib/format';

const ROLE_OPTIONS = [
  {
    value: 'manager',
    label: ROLE_LABELS.manager,
    description: 'Orders and inventory, sees the staff list'
  },
  { value: 'packer', label: ROLE_LABELS.packer, description: 'Picks and packs orders only' }
];

/** Role as radio cards (IAM-W6.3). Owner is never offered; it can be read-only (owner/self). */
export function RolePickerField({ disabled }: { disabled?: boolean }) {
  return <RadioCardsField label='Role' options={ROLE_OPTIONS} disabled={disabled} />;
}
