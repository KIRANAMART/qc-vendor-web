'use client';

import { Skeleton } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { useSnapshot } from '@/lib/forms/use-snapshot';
import { useOwnProfile } from '../api/use-own-profile';
import { ShopForm } from './shop-form';

/** /profile/edit: loads the newest profile, then the form. */
export function ShopEdit() {
  const query = useOwnProfile();
  const { snapshot, reload, reloading } = useSnapshot(query);
  if (snapshot) {
    return (
      <ShopForm key={snapshot.version} profile={snapshot} onReload={reload} reloading={reloading} />
    );
  }
  if (query.error) {
    return (
      <LoadFailed what='your profile' error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  return (
    <div role='status' aria-label='Loading your profile' className='flex max-w-2xl flex-col gap-5'>
      <Skeleton className='h-14 w-full' />
      <Skeleton className='h-14 w-full' />
      <Skeleton className='h-14 w-full' />
    </div>
  );
}
