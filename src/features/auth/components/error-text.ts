// Screen texts for auth errors (wireframe IAM-W6.1). Errors never say whether an account exists.
import { isAuthApiError } from '../api/auth-api-error';

/** " Request id 7f3a91c2." for support, when the server gave one. */
export function requestIdSuffix(e: unknown): string {
  return isAuthApiError(e) && e.requestId ? ` Request id ${e.requestId}.` : '';
}

/** Network, 5xx or anything unknown. */
export function genericError(action: string, e: unknown): string {
  return `Couldn't ${action}. Check your connection and try again.${requestIdSuffix(e)}`;
}

/** 840 -> "14 min", 30 -> "1 min". */
export function minutesText(seconds: number): string {
  return `${Math.max(1, Math.ceil(seconds / 60))} min`;
}
