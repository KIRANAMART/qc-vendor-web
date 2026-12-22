// POST /api/places/search { query, near, session } -> addresses in the vendor's city (KAN-325).
import { placesRoute } from '@/lib/places/route';
import { placeSearchSchema } from '@/lib/places/schemas';
import { placeSearchLimiter } from '@/lib/security/rate-limit';

export const POST = placesRoute(
  placeSearchSchema,
  placeSearchLimiter,
  (places, { query, near, session }) => places.suggest(query, near, session)
);
