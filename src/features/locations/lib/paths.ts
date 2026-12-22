export const LOCATIONS_PATH = '/locations';
export const LOCATIONS_MAP_PATH = `${LOCATIONS_PATH}?view=map`;
export const NEW_LOCATION_PATH = `${LOCATIONS_PATH}/new`;
export const locationPath = (id: string) => `${LOCATIONS_PATH}/${id}`;
export const locationEditPath = (id: string) => `${LOCATIONS_PATH}/${id}/edit`;
/** Back on the list, with "… is ready. Switch it on" for this location. */
export const locationReadyPath = (id: string) => `${LOCATIONS_PATH}?ready=${id}`;
