import { ApiError } from '@/lib/api/api-error';
import type { OwnLocation } from '../types';

export type RemoveBlock = { reason: 'switched_on' } | { reason: 'open_orders'; count: number };

/** Why a location can't be removed yet: from what the list knows, or from the answer of the server. */
export function removeBlock(location: OwnLocation, error?: unknown): RemoveBlock | null {
  if (error instanceof ApiError) {
    if (error.code === 'LOCATION_SWITCHED_ON') return { reason: 'switched_on' };
    if (error.code === 'LOCATION_HAS_OPEN_ORDERS') {
      return { reason: 'open_orders', count: Number(error.problem.open_orders) || 1 };
    }
  }
  if (location.status === 'open') return { reason: 'switched_on' };
  return location.open_orders > 0 ? { reason: 'open_orders', count: location.open_orders } : null;
}

export function blockText(block: RemoveBlock): string {
  if (block.reason === 'switched_on') {
    return 'It is taking orders. Switch it off first, then remove it.';
  }
  return block.count === 1
    ? '1 order is still open at this location. Finish it first, then remove the location.'
    : `${block.count} orders are still open at this location. Finish them first, then remove the location.`;
}
