'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { fakePlaces } from '../lib/fake-places';
import { googlePlaces } from '../lib/google-places';
import type { MapConfig } from '../lib/provider';
import type { AreaMapProps, MapAdapter, ShopMapProps } from '../types';
import { FakeAreaMap } from './fake-area-map';
import { FakeShopMap } from './fake-shop-map';
import { GoogleAreaMap } from './google-area-map';
import { GoogleShopMap } from './google-shop-map';

function adapterFor(config: MapConfig): MapAdapter | null {
  if (config.provider === 'fake') {
    return { ShopMap: FakeShopMap, AreaMap: FakeAreaMap, places: fakePlaces };
  }
  if (config.provider === 'google') {
    const { google, addressSearch } = config;
    return {
      ShopMap: (props: ShopMapProps) => <GoogleShopMap {...props} config={google} />,
      AreaMap: (props: AreaMapProps) => <GoogleAreaMap {...props} config={google} />,
      places: addressSearch ? googlePlaces : null
    };
  }
  return null;
}

const MapContext = createContext<MapAdapter | null>(null);

/** Server pages pass `config={mapConfig()}`; tests can pass their own `adapter`. */
export function MapAdapterProvider({
  config = { provider: 'none' },
  adapter,
  children
}: {
  config?: MapConfig;
  adapter?: MapAdapter;
  children: ReactNode;
}) {
  // Kept between renders: a new adapter would throw the map away and load it again.
  const [fromConfig] = useState(() => adapterFor(config));
  return <MapContext value={adapter ?? fromConfig}>{children}</MapContext>;
}

/** The map to draw, or null when there is none and the position is typed. */
export const useMapAdapter = () => useContext(MapContext);
