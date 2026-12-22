// Calls our own /api/registration/* routes, which keep the applicant's token in an httpOnly cookie.
import { ApiError } from '@/lib/api/api-error';

export async function registrationFetch<T>(path: string, body: unknown = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/registration/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body)
    });
  } catch {
    throw new ApiError(0);
  }
  const answer: unknown = res.status === 204 ? undefined : await res.json().catch(() => undefined);
  if (!res.ok) throw ApiError.fromResponse(res, answer);
  return answer as T;
}
