import type { ApplicationStatus } from '../types';

const LABELS: Record<ApplicationStatus, string> = {
  draft: 'Not sent',
  submitted: 'Submitted',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Rejected'
};

/** From the second submit on it reads "Sent again" (staff call it Resubmitted). */
export const statusLabel = ({
  status,
  submit_count
}: {
  status: ApplicationStatus;
  submit_count: number;
}) => (status === 'submitted' && submit_count > 1 ? 'Sent again' : LABELS[status]);
