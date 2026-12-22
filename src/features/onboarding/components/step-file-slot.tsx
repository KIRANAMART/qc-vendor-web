'use client';

import { DOCUMENTS } from '../config/documents';
import type { RegistrationStepState } from '../hooks/use-registration-step';
import type { DocumentType } from '../types';
import { FileSlot } from './file-slot';

/** The upload box of a registration step. */
export function StepFileSlot({ step, type }: { step: RegistrationStepState; type: DocumentType }) {
  const { uploads } = step;
  return (
    <FileSlot
      name={DOCUMENTS[type].inText}
      file={step.fileOf(type)}
      upload={uploads.states[type]}
      missing={step.missing.includes(type)}
      disabled={step.busy}
      onSend={(file) => uploads.send(type, file)}
      onCancel={() => uploads.cancel(type)}
      onDismiss={() => uploads.dismiss(type)}
    />
  );
}
