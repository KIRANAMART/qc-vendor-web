import type { StepState } from '@kiranamart/ui-web';
import { stepIndex, type StepId } from '../config/steps';
import type { OwnApplication } from '../types';
import { formatDateTime, formatTime, indiaDay } from '@/lib/format';

type Draft = Pick<OwnApplication, 'next_step'>;

/** Finished steps can be opened again; later ones can't be skipped to. */
export const canOpenStep = (application: Draft, step: StepId) =>
  application.next_step !== null && stepIndex(step) <= stepIndex(application.next_step);

export function stepStateOf(application: Draft, step: StepId, current: StepId): StepState {
  if (step === current) return 'current';
  const next = application.next_step ?? 'review';
  return stepIndex(step) < stepIndex(next) ? 'complete' : 'pending';
}

/** "Draft saved 10:42"; with the day when it was not today. */
export function savedText({
  business,
  files,
  saved_at
}: Pick<OwnApplication, 'business' | 'files' | 'saved_at'>): string {
  const { sells, ...texts } = business;
  const empty = files.length === 0 && sells.length === 0 && !Object.values(texts).some(Boolean);
  if (empty) return 'Not saved yet';
  const day = new Date(saved_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return `Draft saved ${day === indiaDay() ? formatTime(saved_at) : formatDateTime(saved_at)}`;
}
