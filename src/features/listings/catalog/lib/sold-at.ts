import { andList } from '../../shared/lib/names';
import type { CatalogPackSize } from '../../types';

interface Place {
  id: string;
  name: string;
}

/** Sold at every location already, so there is nothing to add. */
export const soldEverywhere = ({ listings }: CatalogPackSize, places: Place[], dark: boolean) =>
  dark
    ? listings.length > 0
    : places.length > 0 && places.every(({ id }) => listings.some((l) => l.location_id === id));

/** "You sell it at JP Nagar". Null when it is not sold yet. */
export function soldText(size: CatalogPackSize, places: Place[], dark: boolean): string | null {
  if (size.listings.length === 0) return null;
  if (dark || places.length < 2) return 'You sell it';
  if (soldEverywhere(size, places, dark)) {
    return places.length === 2 ? 'You sell it at both locations' : 'You sell it at all locations';
  }
  const names = places
    .filter(({ id }) => size.listings.some((l) => l.location_id === id))
    .map(({ name }) => name);
  return `You sell it at ${andList(names)}`;
}
