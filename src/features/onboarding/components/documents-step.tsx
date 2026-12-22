'use client';

import { ITEMS } from '../config/details';
import { DOCUMENT_STEP_FILES } from '../config/documents';
import { useRegistrationStep } from '../hooks/use-registration-step';
import type { OwnApplication } from '../types';
import { DocumentCard } from './document-card';
import { StepFileSlot } from './step-file-slot';
import { StepFrame } from './step-frame';

/** Step 3. Only the documents this business needs; bank proof is asked in step 4. */
export function DocumentsStep({ application }: { application: OwnApplication }) {
  const step = useRegistrationStep(application, 'documents');
  return (
    <StepFrame
      step={step}
      title='Your documents'
      description='Clear photos or scans. We use them only to check your business.'
    >
      {DOCUMENT_STEP_FILES.filter((type) => application.required_files.includes(type)).map(
        (type) => (
          <DocumentCard
            key={type}
            type={type}
            fields={ITEMS[type].details.map(step.form.field)}
            slot={<StepFileSlot step={step} type={type} />}
          />
        )
      )}
    </StepFrame>
  );
}
