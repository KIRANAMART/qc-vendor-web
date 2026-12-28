export const stockKeys = {
  all: ['stock'] as const,
  list: (query: object) => ['stock', 'list', query] as const,
  low: (query: object) => ['stock', 'low', query] as const,
  one: (listingId: string) => ['stock', 'one', listingId] as const,
  stores: ['stock', 'stores'] as const,
  reserved: (listingId: string) => ['stock', 'reserved', listingId] as const,
  history: (listingId: string, storeId: string) =>
    ['stock', 'history', listingId, storeId] as const,
  downloadSize: (query: object) => ['stock', 'download-size', query] as const
};

/** Not below stockKeys: a changed number does not change a file. */
export const stockFileKeys = {
  lists: ['stock-files', 'list'] as const,
  list: (page: number) => ['stock-files', 'list', page] as const,
  one: (id: string) => ['stock-files', 'one', id] as const,
  rows: (id: string, query: object) => ['stock-files', 'rows', id, query] as const
};
