import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import { mapConfig } from '@/features/maps/lib/provider';

// The map of this environment (MAP_PROVIDER), for every page about locations.
export default function LocationsLayout({ children }: { children: React.ReactNode }) {
  return <MapAdapterProvider config={mapConfig()}>{children}</MapAdapterProvider>;
}
