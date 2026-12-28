import { FormAlert } from '@/features/auth/components/form-alert';
import { andList, plural } from '@/features/listings/shared/lib/names';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import type { CountEdits } from '../hooks/use-count-edits';

const NAMED = 3;

/** Why something was not saved: nothing at all, or only some of the numbers. */
export function SaveResult({ edits: { error, result } }: { edits: CountEdits }) {
  if (error) {
    const first = error instanceof ApiError && Object.values(error.fieldErrors)[0]?.[0];
    return (
      <FormAlert>
        <strong>Your numbers were not saved.</strong> {first || failureText('save them', error)}
      </FormAlert>
    );
  }
  if (!result) return null;
  const { saved, failed } = result;
  const names = [...new Set(failed.map(({ product }) => product))];
  const look =
    names.length > NAMED ? 'Look at the rows with a message.' : `Look at ${andList(names)}.`;
  return (
    <FormAlert tone='warning'>
      <strong>
        {saved > 0
          ? `${plural(saved, 'number')} saved, ${failed.length} ${failed.length === 1 ? 'was' : 'were'} not.`
          : `${plural(failed.length, 'number')} ${failed.length === 1 ? 'was' : 'were'} not saved.`}
      </strong>{' '}
      {look}
    </FormAlert>
  );
}
