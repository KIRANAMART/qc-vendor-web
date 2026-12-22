'use client';

import { Badge } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { useOwnProfile } from '../api/use-own-profile';
import { BankCard } from './bank-card';
import { BusinessCard } from './business-card';
import { LicenceNotice } from './licence-notice';
import { OtherChanges } from './other-changes';
import { OwnerCard } from './owner-card';
import { ProfileSkeleton } from './profile-skeleton';
import { SellingCard } from './selling-card';
import { SetupCard } from './setup-card';
import { ShopCard } from './shop-card';

/** /profile (VND-W4.1). A manager gets neither the owner nor the bank account from the backend. */
export function BusinessProfile({ canManage }: { canManage: boolean }) {
  const { data: profile, error, refetch } = useOwnProfile();
  if (!profile) {
    return error ? (
      <LoadFailed what='your profile' error={error} onRetry={() => void refetch()} />
    ) : (
      <ProfileSkeleton />
    );
  }
  return (
    <>
      <div className='flex flex-wrap items-center gap-2'>
        <strong className='text-lg'>{profile.shop.name}</strong>
        <Badge variant='success'>Active</Badge>
        <span className='text-muted-foreground text-sm'>Vendor number {profile.number}</span>
      </div>
      <LicenceNotice profile={profile} />
      <SetupCard setup={profile.setup} canManage={canManage} />
      <div className='grid items-start gap-4 lg:grid-cols-2'>
        <div className='flex flex-col gap-4'>
          <ShopCard shop={profile.shop} />
          <SellingCard sells={profile.sells} delivery_mode={profile.delivery_mode} />
          {profile.owner && <OwnerCard owner={profile.owner} />}
        </div>
        <div className='flex flex-col gap-4'>
          <BusinessCard profile={profile} />
          {profile.bank_account && <BankCard bank={profile.bank_account} />}
        </div>
      </div>
      <OtherChanges isOwner={canManage} />
    </>
  );
}
