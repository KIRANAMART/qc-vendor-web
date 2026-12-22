import { ApiError } from '@/lib/api/api-error';

/** One call to our own route /api/places/*. */
export async function postPlaces<T>(operation: 'search' | 'details', body: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/places/${operation}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } catch {
    throw new ApiError(0);
  }
  const answer: unknown = await response.json().catch(() => null);
  if (!response.ok) throw ApiError.fromResponse(response, answer);
  return (answer as { data: T }).data;
}
