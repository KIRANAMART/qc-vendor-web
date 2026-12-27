import { Badge } from '@kiranamart/ui-web';
import type { ListingStatus } from '../../types';
import { STATUS_LABELS } from '../lib/status';

const VARIANT = {
  live: 'success',
  paused: 'outline',
  to_finish: 'warning',
  stopped: 'destructive'
} as const;

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}
