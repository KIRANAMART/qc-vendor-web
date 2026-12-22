import { FormAlert } from '@/features/auth/components/form-alert';
import { licenceWarnings } from '../lib/licence';
import type { OwnProfile } from '../types';

/** Licence ends within 30 days, or has ended. On the profile and on the overview. */
export function LicenceNotice({ profile }: { profile: OwnProfile }) {
  return licenceWarnings(profile).map(({ name, ended, title, text }) => (
    <FormAlert key={name} tone={ended ? 'error' : 'warning'}>
      <strong>{title}</strong> {text} Contact partner support.
    </FormAlert>
  ));
}
