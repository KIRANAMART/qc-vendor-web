'use client';

import { useOwnProfile } from '../api/use-own-profile';
import { LicenceNotice } from './licence-notice';

/** The licence line on the overview. Says nothing while loading or when it can't be loaded. */
export function OverviewNotice() {
  const { data } = useOwnProfile();
  return data ? <LicenceNotice profile={data} /> : null;
}
