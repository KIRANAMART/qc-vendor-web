'use client';

import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import type { OwnProfile } from '@/features/profile/types';
import { useSnapshot } from '@/lib/forms/use-snapshot';
import { useLocation } from '../api/use-location';
import { useUpdateLocation } from '../api/use-update-location';
import { toLocationValues } from '../lib/values';
import type { OwnLocation } from '../types';
import { FormSkeleton } from './form-skeleton';
import { LocationForm } from './location-form';
import { LocationPageHeader } from './location-page-header';
import { LocationProblem } from './location-problem';
import { LocationStatusBadge } from './location-status-badge';

/** /locations/[id]/edit: loads the newest location, then the shared form. */
export function LocationEdit({ id }: { id: string }) {
  const profile = useOwnProfile();
  const location = useLocation(id);
  const { snapshot, reload, reloading } = useSnapshot(location);
  if (snapshot && profile.data) {
    return (
      <LoadedLocation
        key={snapshot.version}
        saved={snapshot}
        profile={profile.data}
        onReload={() => void reload()}
        reloading={reloading}
      />
    );
  }
  const failed = [location, profile].find(({ error, isFetching }) => error && !isFetching);
  return failed ? (
    <LocationProblem error={failed.error} onRetry={() => void failed.refetch()} />
  ) : (
    <FormSkeleton />
  );
}

function LoadedLocation({
  saved,
  profile,
  ...reload
}: {
  saved: OwnLocation;
  profile: OwnProfile;
  onReload: () => void;
  reloading: boolean;
}) {
  const update = useUpdateLocation(saved);
  return (
    <>
      <LocationPageHeader
        title={saved.name}
        actions={saved.status && <LocationStatusBadge status={saved.status} />}
      />
      <LocationForm
        profile={profile}
        initial={toLocationValues(saved)}
        saved={saved}
        save={update.mutateAsync}
        {...reload}
      />
    </>
  );
}
