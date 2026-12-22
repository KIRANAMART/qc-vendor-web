'use client';

import { Field, FieldDescription, FieldLabel, Input } from '@kiranamart/ui-web';
import { useRegistrationStep } from '../hooks/use-registration-step';
import { formatPhone } from '@/lib/format';
import type { OwnApplication } from '../types';
import { FieldRow } from '@/components/form/field-row';
import { StepFrame } from './step-frame';

/** Step 2. The mobile is the one checked with the code, so it is locked. */
export function OwnerStep({ application }: { application: OwnApplication }) {
  const step = useRegistrationStep(application, 'owner');
  const { field } = step.form;
  return (
    <StepFrame
      step={step}
      title='The owner'
      description='This person gets the owner login when you are approved.'
    >
      <FieldRow>
        {field('owner_name')}
        <Field data-disabled>
          <FieldLabel htmlFor='owner_phone'>Mobile number</FieldLabel>
          <Input
            id='owner_phone'
            value={formatPhone(application.owner.owner_phone)}
            readOnly
            aria-describedby='owner_phone-help'
            className='bg-muted'
          />
          <FieldDescription id='owner_phone-help'>
            ✓ Checked with a code. This is the login.
          </FieldDescription>
        </Field>
      </FieldRow>
      {field('owner_email')}
    </StepFrame>
  );
}
