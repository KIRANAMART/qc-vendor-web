'use client';

import { Switch } from '@/components/switch';
import { listingName } from '../../shared/lib/names';
import type { Listing } from '../../types';
import { useListingSwitch } from '../hooks/use-listing-switch';

/** Only live and paused products can be switched; the others say what they wait for. */
export function ListingSwitch({ listing }: { listing: Listing }) {
  const { pending, set } = useListingSwitch(listing);
  const { status } = listing;
  return (
    <Switch
      checked={status === 'live'}
      disabled={pending || (status !== 'live' && status !== 'paused')}
      label={`Sell ${listingName(listing)}`}
      onChange={set}
    />
  );
}
