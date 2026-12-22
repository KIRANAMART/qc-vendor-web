import type { ComponentType } from 'react';

export interface MapPoint {
  latitude: number;
  longitude: number;
}

export interface ShopMapProps {
  /** Name of the map for screen readers. */
  label: string;
  pin: MapPoint | null;
  /** Where the map opens while there is no pin: the vendor's city. */
  centre: MapPoint;
  /** The delivery area: a circle around the pin. */
  radiusKm: number | null;
  /** The saved area, drawn as a dotted line while it is being changed. */
  saved?: { point: MapPoint; radiusKm: number } | null;
  /** Called when the pin is placed or dragged. Leave it out for a map that only shows. */
  onMove?: (point: MapPoint) => void;
  invalid?: boolean;
  describedBy?: string;
  /** The map could not load; the screen then falls back to typed numbers. */
  onFail: () => void;
}

/** A delivery area on the map of all locations. */
export interface MapArea {
  id: string;
  label: string;
  point: MapPoint;
  radiusKm: number;
  /** False is drawn grey and dashed: nobody can order there now. */
  active: boolean;
}

export interface AreaMapProps {
  label: string;
  /** At least one. The map shows all of them. */
  areas: MapArea[];
  onFail: () => void;
}

/** One hit of the address search. */
export interface FoundPlace {
  id: string;
  /** "112, Outer Ring Road" */
  street: string;
  area: string | null;
  city: string;
  pincode: string | null;
  point: MapPoint;
}

/**
 * One map provider. Screens only know this shape, so Google Maps (KAN-325) is one more object in
 * map-adapter-provider.tsx and no change to a screen. Same idea as qc-admin-web.
 */
export interface MapAdapter {
  ShopMap: ComponentType<ShopMapProps>;
  AreaMap: ComponentType<AreaMapProps>;
  /** Places near this point that match the text. */
  searchAddress: (query: string, near: MapPoint) => Promise<FoundPlace[]>;
}
