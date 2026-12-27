import { Badge } from '@kiranamart/ui-web';
import type { RequestStatus } from '../../types';
import { REQUEST_STATUS_LABELS } from '../lib/labels';

const VARIANT = {
  waiting: 'warning',
  approved: 'success',
  rejected: 'destructive',
  withdrawn: 'outline'
} as const;

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge variant={VARIANT[status]}>{REQUEST_STATUS_LABELS[status]}</Badge>;
}
