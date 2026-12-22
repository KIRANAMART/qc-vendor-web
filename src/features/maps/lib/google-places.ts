import { postPlaces } from '../api/post-places';
import type { FoundPlace, PlaceFinder, PlaceSuggestion } from '../types';

/** Google's address search, asked by our server: its key is secret. */
export const googlePlaces: PlaceFinder = {
  suggest: (query, near, session) =>
    postPlaces<PlaceSuggestion[]>('search', { query, near, session }),
  details: (id, session) => postPlaces<FoundPlace>('details', { id, session })
};
