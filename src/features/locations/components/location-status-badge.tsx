import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS } from '../lib/status';
import type { LocationStatus } from '../types';

const VARIANT = { open: 'success', closed: 'outline', setup: 'warning' } as const;

export function LocationStatusBadge({ status }: { status: LocationStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}
