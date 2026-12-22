// Shared by POST /api/places/search and /details (KAN-325): who may ask, how often, and what a
// problem looks like. Only people who can add a location get here, because every call costs money.
import type { z } from 'zod';
import { problem } from '@/lib/api/problem';
import { LOCATIONS_MANAGE, can } from '@/lib/auth/permissions';
import { getCurrentVendorUser, isSameOriginJson } from '@/lib/auth/session';
import type { RateLimiter } from '@/lib/security/rate-limit';
import { placesProvider } from './index';
import { PlacesError, type PlacesProvider } from './types';

export function placesRoute<S extends z.ZodType>(
  schema: S,
  limiter: RateLimiter,
  ask: (places: PlacesProvider, input: z.infer<S>) => Promise<unknown>
) {
  return async (req: Request): Promise<Response> => {
    const requestId = req.headers.get('x-request-id');
    const refuse = (status: number, code: string, detail: string, retryAfter?: number) =>
      problem(status, code, detail, { requestId, retryAfter });

    if (!isSameOriginJson(req)) return refuse(403, 'FORBIDDEN', 'Cross-site request refused.');
    const user = await getCurrentVendorUser();
    if (!user) {
      return refuse(401, 'UNAUTHENTICATED', 'Your session has ended. Please sign in again.');
    }
    if (!can(user, LOCATIONS_MANAGE)) {
      return refuse(403, 'FORBIDDEN', "You don't have access to this.");
    }
    const places = placesProvider();
    if (!places) return refuse(404, 'NOT_FOUND', 'Address search is switched off.');

    const input = schema.safeParse(await req.json().catch(() => null));
    if (!input.success) return refuse(400, 'VALIDATION_FAILED', 'This search is not valid.');
    const wait = limiter.hit(user.id);
    if (wait !== null) {
      return refuse(429, 'RATE_LIMITED', 'Too many searches. Wait a minute.', wait);
    }

    try {
      const data = await ask(places, input.data);
      return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      if (!(error instanceof PlacesError)) throw error;
      console.error('address search failed:', error.message, 'request', requestId);
      return refuse(502, 'PLACES_UNAVAILABLE', "Address search isn't working right now.");
    }
  };
}
