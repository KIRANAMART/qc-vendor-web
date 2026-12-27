import { cn } from '@kiranamart/ui-web';
import type { Listing } from '../../types';
import { statusNote } from '../lib/status';
import { ListingStatusBadge } from './listing-status-badge';

export function ListingStatusText({ listing }: { listing: Listing }) {
  const note = statusNote(listing);
  return (
    <span className='flex flex-wrap items-center gap-x-2 gap-y-1 md:flex-col md:items-start'>
      <ListingStatusBadge status={listing.status} />
      {note && (
        <span
          className={cn(
            'text-xs',
            listing.status === 'live' ? 'text-destructive' : 'text-muted-foreground'
          )}
        >
          {note}
        </span>
      )}
    </span>
  );
}
