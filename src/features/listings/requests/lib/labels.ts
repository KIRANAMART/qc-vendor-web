import type { RejectReason, RequestStatus } from '../../types';

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: 'Waiting',
  approved: 'Approved',
  rejected: 'Rejected',
  withdrawn: 'Taken back'
};

/** The same words our staff pick from (qc-admin-web, catalog-approvals). */
export const REJECT_REASON_LABELS: Record<RejectReason, string> = {
  photos_not_usable: 'Photos not usable',
  details_wrong: 'Details missing or wrong',
  not_allowed_to_sell: 'Not allowed to sell',
  outside_categories: 'Outside our categories',
  needs_prescription: 'Needs a prescription',
  other: 'Other'
};
