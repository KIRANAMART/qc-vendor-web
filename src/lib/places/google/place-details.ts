// https://developers.google.com/maps/documentation/places/web-service/place-details
import { z } from 'zod';
import type { FoundPlace } from '@/features/maps/types';
import { addressFrom } from './address-parts';
import { callGoogle, type GoogleAccess } from './call-google';

const ENDPOINT = 'https://places.googleapis.com/v1/places/';
/** Only fields of the cheapest price group (Essentials). The name of the place costs more. */
const FIELDS = 'location,addressComponents';

const answerSchema = z.object({
  location: z.object({ latitude: z.number(), longitude: z.number() }),
  addressComponents: z
    .array(z.object({ longText: z.string().default(''), types: z.array(z.string()).default([]) }))
    .default([])
});

export async function placeDetails(
  google: GoogleAccess,
  id: string,
  session: string
): Promise<FoundPlace> {
  const url = new URL(ENDPOINT + encodeURIComponent(id));
  url.search = new URLSearchParams({
    sessionToken: session,
    languageCode: 'en',
    regionCode: 'in'
  }).toString();
  const { location, addressComponents } = await callGoogle(
    google,
    'place details',
    answerSchema,
    url,
    { headers: { 'X-Goog-Api-Key': google.serverKey, 'X-Goog-FieldMask': FIELDS } }
  );
  return {
    // 6 decimals is 10 cm, as the backend saves it.
    point: {
      latitude: Number(location.latitude.toFixed(6)),
      longitude: Number(location.longitude.toFixed(6))
    },
    ...addressFrom(addressComponents.map(({ longText, types }) => ({ text: longText, types })))
  };
}
