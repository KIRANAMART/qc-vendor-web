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

/** One line of the address search. Where it is comes from `details`, once it is picked. */
export interface PlaceSuggestion {
  id: string;
  /** "112, Outer Ring Road" */
  title: string;
  /** "Banashankari 2nd Stage, Bengaluru" */
  subtitle: string;
}

/** The picked place: the pin, and what is known of its address. */
export interface FoundPlace {
  point: MapPoint;
  street: string | null;
  area: string | null;
  pincode: string | null;
}

export interface PlaceFinder {
  /** Places near this point that match the text. */
  suggest: (query: string, near: MapPoint, session: string) => Promise<PlaceSuggestion[]>;
  /** `session` is the one of the suggestions: Google bills typing and picking together. */
  details: (id: string, session: string) => Promise<FoundPlace>;
}

/**
 * One map provider (drawn test map, Google Maps). Screens only know this shape, so another provider
 * is one more case in map-adapter-provider.tsx and no change to a screen. Same idea as qc-admin-web.
 */
export interface MapAdapter {
  ShopMap: ComponentType<ShopMapProps>;
  AreaMap: ComponentType<AreaMapProps>;
  /** Null: the map works, but there is no address search. */
  places: PlaceFinder | null;
}
