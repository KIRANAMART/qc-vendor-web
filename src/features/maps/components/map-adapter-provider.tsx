'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { fakeSearch } from '../lib/fake-search';
import type { MapProviderName } from '../lib/provider';
import type { MapAdapter } from '../types';
import { FakeAreaMap } from './fake-area-map';
import { FakeShopMap } from './fake-shop-map';

const ADAPTERS: Record<MapProviderName, MapAdapter | null> = {
  none: null,
  fake: { ShopMap: FakeShopMap, AreaMap: FakeAreaMap, searchAddress: fakeSearch }
};

const MapContext = createContext<MapAdapter | null>(null);

/** Server pages pass `provider={mapProvider()}`; tests can pass their own `adapter`. */
export function MapAdapterProvider({
  provider = 'none',
  adapter = ADAPTERS[provider],
  children
}: {
  provider?: MapProviderName;
  adapter?: MapAdapter | null;
  children: ReactNode;
}) {
  return <MapContext value={adapter}>{children}</MapContext>;
}

/** The map to draw, or null when there is none and the position is typed. */
export const useMapAdapter = () => useContext(MapContext);
