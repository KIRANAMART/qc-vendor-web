import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ITEM_TITLES } from '../config/labels';
import { STEPS } from '../config/steps';
import { stepPath } from '../lib/paths';
import type { MissingThing } from '../types';

/** The answer to "Submit" when a step is not complete any more, with a link to each step. */
export function MissingAlert({ missing }: { missing: MissingThing[] }) {
  return (
    <FormAlert>
      <strong>
        {missing.length} {missing.length === 1 ? 'thing is' : 'things are'} missing.
      </strong>
      <ul className='flex flex-col gap-1'>
        {missing.map(({ step, item, field, message }) => (
          <li key={field}>
            {ITEM_TITLES[item]}: {message}{' '}
            <Link href={stepPath(step)} className='font-semibold underline underline-offset-4'>
              Go to {STEPS.find((s) => s.id === step)?.title}
            </Link>
          </li>
        ))}
      </ul>
    </FormAlert>
  );
}
