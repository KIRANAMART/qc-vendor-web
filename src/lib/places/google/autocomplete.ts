// https://developers.google.com/maps/documentation/places/web-service/place-autocomplete
import { z } from 'zod';
import type { MapPoint, PlaceSuggestion } from '@/features/maps/types';
import { callGoogle, type GoogleAccess } from './call-google';

const ENDPOINT = 'https://places.googleapis.com/v1/places:autocomplete';
/** A shop must be this close to the middle of its city (backend rule). Also Google's maximum. */
const CITY_RADIUS_M = 50_000;
/** Nobody has a shop "in Karnataka". */
const TOO_WIDE = ['country', 'administrative_area_level_1', 'administrative_area_level_2'];

const text = z.object({ text: z.string() });
const answerSchema = z.object({
  suggestions: z
    .array(
      z.object({
        placePrediction: z.object({
          placeId: z.string(),
          structuredFormat: z.object({ mainText: text, secondaryText: text.optional() }),
          types: z.array(z.string()).default([])
        })
      })
    )
    .default([])
});

export async function autocomplete(
  google: GoogleAccess,
  query: string,
  near: MapPoint,
  session: string
): Promise<PlaceSuggestion[]> {
  const { suggestions } = await callGoogle(google, 'place search', answerSchema, ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': google.serverKey,
      'X-Goog-FieldMask': ['placeId', 'structuredFormat', 'types']
        .map((field) => `suggestions.placePrediction.${field}`)
        .join(',')
    },
    body: JSON.stringify({
      input: query,
      sessionToken: session,
      includedRegionCodes: ['in'],
      regionCode: 'in',
      languageCode: 'en',
      // Only this city: a pin anywhere else is refused when saving.
      locationRestriction: { circle: { center: near, radius: CITY_RADIUS_M } }
    })
  });
  return suggestions
    .map((suggestion) => suggestion.placePrediction)
    .filter(({ types }) => !types.some((type) => TOO_WIDE.includes(type)))
    .map(({ placeId, structuredFormat: { mainText, secondaryText } }) => ({
      id: placeId,
      title: mainText.text,
      subtitle: secondaryText?.text ?? ''
    }));
}
