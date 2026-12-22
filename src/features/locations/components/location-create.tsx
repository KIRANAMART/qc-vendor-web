'use client';

import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { useCreateLocation } from '../api/use-create-location';
import { useLocationList } from '../api/use-location-list';
import { newLocationValues } from '../lib/values';
import { FormSkeleton } from './form-skeleton';
import { LocationForm } from './location-form';
import { LocationPageHeader } from './location-page-header';
import { LocationProblem } from './location-problem';

const TITLE = 'Add location';

/** /locations/new */
export function LocationCreate() {
  const profile = useOwnProfile();
  const list = useLocationList();
  const create = useCreateLocation();
  const failed = [profile, list].find(({ data, error }) => !data && error);
  if (failed) {
    return <LocationProblem error={failed.error} onRetry={() => void failed.refetch()} />;
  }
  if (!profile.data || !list.data) return <FormSkeleton title={TITLE} />;
  return (
    <>
      <LocationPageHeader title={TITLE} crumb='New' />
      <LocationForm
        profile={profile.data}
        initial={newLocationValues(profile.data, list.data.data.length === 0)}
        save={create.mutateAsync}
      />
    </>
  );
}
