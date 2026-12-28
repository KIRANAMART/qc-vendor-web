'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { DiscardDialog } from '@/components/discard-dialog';
import { formatPaise } from '@/features/listings/shared/lib/money';
import type { VendorPrice } from '../types';
import { MrpForm } from './mrp-form';
import { PricePanel } from './price-panel';

/** ?mrp=: the only way to a price above the MRP of our catalog. */
export function MrpPanel({
  listingId,
  known,
  onClose
}: {
  listingId: string;
  known?: VendorPrice;
  onClose: () => void;
}) {
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <PricePanel
        title='Ask for a new MRP'
        description='For packs with a higher printed MRP than in our catalog.'
        listingId={listingId}
        known={known}
        onClose={() => (dirty ? setAsking(true) : onClose())}
      >
        {(price) => {
          const { mrp_paise, mrp_request, loose } = price;
          if (loose || mrp_paise === null) {
            return (
              <p className='p-4 text-sm'>
                {loose
                  ? 'Loose items have no printed MRP. Call partner support to change the highest price.'
                  : 'This product has no MRP yet. We add it first.'}
              </p>
            );
          }
          if (mrp_request?.status === 'waiting') {
            return (
              <p className='p-4 text-sm'>
                You asked for the new MRP {formatPaise(mrp_request.mrp_paise)} already. We answer by
                SMS.
              </p>
            );
          }
          return (
            <MrpForm
              price={{ ...price, mrp_paise }}
              onDirty={setDirty}
              onSent={() => {
                toast.success('Request sent. We answer by SMS');
                onClose();
              }}
            />
          );
        }}
      </PricePanel>
      <DiscardDialog open={asking} onOpenChange={setAsking} onDiscard={onClose} />
    </>
  );
}
