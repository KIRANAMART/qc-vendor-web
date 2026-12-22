// POST /api/places/details { id, session } -> pin and address of a picked search result (KAN-325).
import { placesRoute } from '@/lib/places/route';
import { placeDetailsSchema } from '@/lib/places/schemas';
import { placeDetailsLimiter } from '@/lib/security/rate-limit';

export const POST = placesRoute(
  placeDetailsSchema,
  placeDetailsLimiter,
  (places, { id, session }) => places.details(id, session)
);
