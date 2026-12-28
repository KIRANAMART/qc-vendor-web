export const priceKeys = {
  all: ['prices'] as const,
  list: (query: object) => ['prices', 'list', query] as const,
  one: (listingId: string) => ['prices', 'one', listingId] as const,
  same: (listingId: string) => ['prices', 'same', listingId] as const,
  history: (listingId: string) => ['prices', 'history', listingId] as const
};
