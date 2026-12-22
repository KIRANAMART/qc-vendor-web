import type { z } from 'zod';
import { PlacesError } from '../types';

export interface GoogleAccess {
  serverKey: string;
  fetchFn: typeof fetch;
}

const TIMEOUT_MS = 5_000;

/** One request to Google with a time limit and a checked answer. */
export async function callGoogle<S extends z.ZodType>(
  { fetchFn }: GoogleAccess,
  what: string,
  schema: S,
  url: string | URL,
  init: RequestInit = {}
): Promise<z.infer<S>> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetchFn(url, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    body = await response.json();
  } catch (error) {
    // Only the kind of error: the full one can hold the URL, with what the vendor typed.
    throw new PlacesError(`${what}: no answer (${error instanceof Error ? error.name : '?'})`);
  }
  if (!response.ok) {
    const { error } = (body ?? {}) as { error?: { status?: string; message?: string } };
    throw new PlacesError(
      `${what}: ${response.status} ${error?.status ?? ''} ${error?.message ?? ''}`
    );
  }
  const answer = schema.safeParse(body);
  if (!answer.success) throw new PlacesError(`${what}: unexpected answer`);
  return answer.data;
}
