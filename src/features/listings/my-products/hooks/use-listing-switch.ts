'use client';

import { toast } from '@kiranamart/ui-web';
import { failureText } from '@/lib/api/failure-text';
import { listingName } from '../../shared/lib/names';
import type { Listing } from '../../types';
import { usePauseListing } from '../api/use-pause-listing';
import { useResumeListing } from '../api/use-resume-listing';

/** Pause without a question, with Undo in the message; or put on sale again (CAT-W4.1). */
export function useListingSwitch(listing: Listing) {
  const pause = usePauseListing(listing.id);
  const resume = useResumeListing(listing.id);
  const name = listingName(listing);

  const putOnSale = async () => {
    try {
      await resume.mutateAsync();
      toast.success(`${name} is on sale`);
    } catch (error) {
      toast.error(failureText(`put ${name} on sale`, error));
    }
  };
  const stop = async () => {
    try {
      await pause.mutateAsync();
      toast(`${name} is paused`, { action: { label: 'Undo', onClick: () => void putOnSale() } });
    } catch (error) {
      toast.error(failureText(`pause ${name}`, error));
    }
  };
  return {
    pending: pause.isPending || resume.isPending,
    set: (onSale: boolean) => void (onSale ? putOnSale() : stop())
  };
}
