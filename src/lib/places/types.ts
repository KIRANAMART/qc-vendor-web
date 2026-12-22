import type { PlaceFinder } from '@/features/maps/types';

/** Finds addresses for the location form. Runs on the server only, because its key is secret. */
export type PlacesProvider = PlaceFinder;

/** The provider did not answer or refused us. `message` is for the server log, never for the screen. */
export class PlacesError extends Error {
  override name = 'PlacesError';
}
