import { ApiError } from './api-error';

/** "Couldn't save. Check your internet and try again. Request id 3c19-77d0." */
export function failureText(what: string, error: unknown): string {
  const id = error instanceof ApiError && error.requestId ? ` Request id ${error.requestId}.` : '';
  const reason =
    error instanceof ApiError && !error.isRetryable
      ? error.message
      : 'Check your internet and try again.';
  return `Couldn't ${what}. ${reason}${id}`;
}
