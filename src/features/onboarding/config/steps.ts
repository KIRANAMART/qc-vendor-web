import type { SaveStep } from '../types';

export type StepId = SaveStep | 'review';

/** The five registration steps (VND-W3), in order. The stepper, the routes and "resume" use this list. */
export const STEPS: { id: StepId; title: string }[] = [
  { id: 'business', title: 'Business' },
  { id: 'owner', title: 'Owner' },
  { id: 'documents', title: 'Documents' },
  { id: 'bank', title: 'Bank' },
  { id: 'review', title: 'Review' }
];

export const stepIndex = (id: StepId) => STEPS.findIndex((step) => step.id === id);
export const isStepId = (value: string): value is StepId => STEPS.some((s) => s.id === value);
