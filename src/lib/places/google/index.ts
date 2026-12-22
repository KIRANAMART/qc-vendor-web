import type { PlacesProvider } from '../types';
import { autocomplete } from './autocomplete';
import { placeDetails } from './place-details';

/** Google Places API (New), called with the secret server key (KAN-325, as in qc-customer-web). */
export function googlePlacesProvider(
  serverKey: string,
  fetchFn: typeof fetch = fetch
): PlacesProvider {
  const google = { serverKey, fetchFn };
  return {
    suggest: (query, near, session) => autocomplete(google, query, near, session),
    details: (id, session) => placeDetails(google, id, session)
  };
}
