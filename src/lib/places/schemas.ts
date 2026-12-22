import { z } from 'zod';

/** Google's rule for session tokens: up to 36 characters that are safe in a URL. */
const session = z.string().regex(/^[\w-]{1,36}$/);

export const placeSearchSchema = z.object({
  query: z.string().trim().min(3).max(200),
  /** The vendor's city, inside India. */
  near: z.object({
    latitude: z.number().min(6).max(38),
    longitude: z.number().min(68).max(98)
  }),
  session
});

export const placeDetailsSchema = z.object({ id: z.string().regex(/^[\w-]{1,300}$/), session });
