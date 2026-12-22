'use client';

import { buttonVariants } from '@kiranamart/ui-web';
import { MapPin, Plus } from 'lucide-react';
import Link from 'next/link';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { NEW_LOCATION_PATH } from '../lib/paths';

export function EmptyLocations({ canManage }: { canManage: boolean }) {
  const inDarkStores = useOwnProfile().data?.delivery_mode === 'dark_store_stock';
  if (!canManage) {
    return <p className='text-muted-foreground'>The owner has not added a location yet.</p>;
  }
  return (
    <div className='flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-12 text-center'>
      <MapPin aria-hidden='true' className='text-primary size-8' />
      <h2 className='text-lg font-semibold'>Add your first shop location</h2>
      <p className='text-muted-foreground max-w-md text-sm'>
        {inDarkStores
          ? 'Tell us where your shop is. We return stock and collect papers there.'
          : 'Tell us where your shop is, when it is open and how far you deliver. You need one before you can take orders.'}
      </p>
      <Link href={NEW_LOCATION_PATH} className={buttonVariants({ size: 'lg' })}>
        <Plus aria-hidden='true' />
        Add location
      </Link>
    </div>
  );
}
