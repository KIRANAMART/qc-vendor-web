import { mapConfig } from '@/features/maps/lib/provider';
import { googlePlacesProvider } from './google';
import type { PlacesProvider } from './types';

/** The search that belongs to MAP_PROVIDER, or null: the drawn test map searches in the browser. */
export function placesProvider(
  env: Record<string, string | undefined> = process.env
): PlacesProvider | null {
  const config = mapConfig(env);
  const serverKey = env.GOOGLE_MAPS_SERVER_KEY?.trim();
  return config.provider === 'google' && serverKey ? googlePlacesProvider(serverKey) : null;
}
