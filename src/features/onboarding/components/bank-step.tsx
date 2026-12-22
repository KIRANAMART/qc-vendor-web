'use client';

import { useRegistrationStep } from '../hooks/use-registration-step';
import type { OwnApplication } from '../types';
import { DocumentCard } from './document-card';
import { FieldRow } from '@/components/form/field-row';
import { StepFileSlot } from './step-file-slot';
import { StepFrame } from './step-frame';

/** Step 4. The account number is hidden after saving; an empty box keeps it. */
export function BankStep({ application }: { application: OwnApplication }) {
  const step = useRegistrationStep(application, 'bank');
  const { field } = step.form;
  return (
    <StepFrame step={step} title='Bank account' description='We pay your sales into this account.'>
      {field('bank_account_name')}
      <FieldRow>
        {field('bank_account_number')}
        {field('bank_account_number_confirmation')}
        {field('bank_ifsc')}
      </FieldRow>
      <DocumentCard type='bank_proof' slot={<StepFileSlot step={step} type='bank_proof' />} />
    </StepFrame>
  );
}
