'use client';

import { FormAlert } from '@/features/auth/components/form-alert';
import { STEPS, stepIndex } from '../config/steps';
import { DOCUMENTS } from '../config/documents';
import type { RegistrationStepState } from '../hooks/use-registration-step';
import { stepPath } from '../lib/paths';
import { savedText } from '../lib/progress';
import { PageHeading } from './page-heading';
import { RegistrationFrame } from './registration-frame';
import { RegistrationProgress } from './registration-progress';
import { SessionHeader } from './session-header';
import { StepActions } from './step-actions';

/** Header, progress, title, messages and buttons around the fields of steps 1 to 4. */
export function StepFrame({
  step,
  title,
  description,
  children
}: {
  step: RegistrationStepState;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const { application, failure, missing, busy, uploads } = step;
  const previous = STEPS[stepIndex(step.id) - 1];
  return (
    <RegistrationFrame
      header={
        <SessionHeader
          phone={application.owner.owner_phone}
          saved={savedText(application)}
          exitLabel='Save and exit'
          disabled={busy || uploads.busy}
          onExit={() => void step.saveAndExit()}
        />
      }
    >
      <RegistrationProgress
        application={application}
        current={step.id}
        onOpen={busy || uploads.busy ? undefined : (id) => void step.leaveTo(stepPath(id))}
      />
      <PageHeading title={title}>{description}</PageHeading>
      <form
        ref={step.container}
        noValidate
        className='flex flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          void step.saveAndContinue();
        }}
      >
        {failure && <FormAlert>{failure}</FormAlert>}
        {missing.length > 0 && (
          <FormAlert>
            <strong>
              {missing.length} {missing.length === 1 ? 'file is' : 'files are'} missing.
            </strong>{' '}
            Add your {missing.map((type) => DOCUMENTS[type].inText).join(', ')} to continue.
          </FormAlert>
        )}
        <fieldset disabled={busy} className='flex min-w-0 flex-col gap-5'>
          {children}
        </fieldset>
        <StepActions
          label={uploads.busy ? 'Wait for the upload' : 'Save and continue'}
          loading={busy}
          disabled={uploads.busy}
          onBack={previous && (() => void step.leaveTo(stepPath(previous.id)))}
        />
      </form>
    </RegistrationFrame>
  );
}
