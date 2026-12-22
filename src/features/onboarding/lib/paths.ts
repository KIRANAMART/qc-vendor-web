import { APPLICATION_PATH, REGISTER_PATH, isRegistrationPage } from '@/lib/registration/pages';
import type { StepId } from '../config/steps';
import type { OwnApplication } from '../types';

export { APPLICATION_PATH, REGISTER_PATH };

export const stepPath = (step: StepId) => `${REGISTER_PATH}/${step}`;

/** Where this application goes on: the first step that is not complete, else the status page. */
export const resumePath = (application: Pick<OwnApplication, 'next_step'>) =>
  application.next_step ? stepPath(application.next_step) : APPLICATION_PATH;

/** ?next= after "please confirm your number again": only our own registration pages. */
export function safeRegistrationNext(next: string | undefined): string | null {
  return next && next !== REGISTER_PATH && isRegistrationPage(next) ? next : null;
}
