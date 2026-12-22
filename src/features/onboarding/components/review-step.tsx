'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { onboardingKeys } from '../api/keys';
import { useSubmitApplication } from '../api/use-submit-application';
import { useExit } from '../hooks/use-exit';
import { failureText } from '@/lib/api/failure-text';
import { isOutdated, missingOf } from '../lib/errors';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { stepPath } from '../lib/paths';
import { savedText } from '../lib/progress';
import { agreementSchema } from '../schemas/agreement';
import type { MissingThing, OwnApplication } from '../types';
import { ApplicationSummary } from './application-summary';
import { MissingAlert } from './missing-alert';
import { PageHeading } from './page-heading';
import { RegistrationFrame } from './registration-frame';
import { RegistrationProgress } from './registration-progress';
import { SessionHeader } from './session-header';
import { StepActions } from './step-actions';

/** Step 5: check everything, two ticks, submit. After that the status page opens by itself. */
export function ReviewStep({ application }: { application: OwnApplication }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const submit = useSubmitApplication();
  const { exit, exiting } = useExit();
  const container = useRef<HTMLFormElement>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [missing, setMissing] = useState<MissingThing[]>([]);

  const form = useAppForm({
    defaultValues: { details_confirmed: false, terms_accepted: false },
    validators: { onSubmit: agreementSchema },
    onSubmitInvalid: () => focusFirstProblem(container.current),
    onSubmit: async ({ value }) => {
      setFailure(null);
      setMissing([]);
      try {
        await submit.mutateAsync(value);
      } catch (error) {
        const things = missingOf(error);
        setMissing(things);
        if (things.length > 0) return container.current?.scrollIntoView();
        // Sent from another tab already: the fresh status opens the status page.
        if (isOutdated(error)) {
          return queryClient.invalidateQueries({ queryKey: onboardingKeys.application });
        }
        setFailure(failureText('submit', error));
      }
    }
  });
  const busy = submit.isPending || exiting;

  return (
    <RegistrationFrame
      header={
        <SessionHeader
          phone={application.owner.owner_phone}
          saved={savedText(application)}
          disabled={busy}
          onExit={() => void exit()}
        />
      }
    >
      <RegistrationProgress
        application={application}
        current='review'
        onOpen={busy ? undefined : (id) => router.push(stepPath(id))}
      />
      <PageHeading title='Check and submit'>
        You can&apos;t change anything while we review it.
      </PageHeading>
      <form
        ref={container}
        noValidate
        className='flex flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        {missing.length > 0 && <MissingAlert missing={missing} />}
        <ApplicationSummary
          application={application}
          editable={!busy}
          problems={missing.map((thing) => thing.step)}
        />
        <fieldset disabled={busy} className='flex flex-col gap-3'>
          <form.AppField
            name='details_confirmed'
            children={(f) => (
              <f.CheckboxField label='These details and files are true and belong to this business.' />
            )}
          />
          <form.AppField
            name='terms_accepted'
            children={(f) => (
              <f.CheckboxField label='I agree to the vendor terms and to KiranaMart checking these details.' />
            )}
          />
        </fieldset>
        {failure && <FormAlert>{failure}</FormAlert>}
        <StepActions
          label={submit.isPending ? 'Submitting…' : 'Submit application'}
          loading={submit.isPending}
          disabled={exiting}
          onBack={() => router.push(stepPath('bank'))}
        />
      </form>
    </RegistrationFrame>
  );
}
