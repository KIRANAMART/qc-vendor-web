import { Badge } from '@kiranamart/ui-web';
import { ROLE_LABELS, STATUS_LABELS } from '../lib/format';
import type { VendorStaffRole, VendorStaffStatus } from '../types';

const STATUS_VARIANT = { active: 'success', invited: 'info', inactive: 'outline' } as const;
const ROLE_VARIANT = { owner: 'default', manager: 'info', packer: 'outline' } as const;

export function StaffStatusBadge({ status }: { status: VendorStaffStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function StaffRoleBadge({ role }: { role: VendorStaffRole }) {
  return <Badge variant={ROLE_VARIANT[role]}>{ROLE_LABELS[role]}</Badge>;
}
