export const listingKeys = {
  all: ['listings'] as const,
  list: (query: object) => ['listings', 'list', query] as const
};

export const catalogKeys = {
  all: ['catalog'] as const,
  products: (query: object) => ['catalog', 'products', query] as const,
  product: (id: string) => ['catalog', 'product', id] as const,
  categories: ['catalog', 'categories'] as const,
  brands: (search: string) => ['catalog', 'brands', search] as const,
  check: (search: string) => ['catalog', 'check', search] as const
};

export const requestKeys = {
  all: ['product-requests'] as const,
  list: (query: object) => ['product-requests', 'list', query] as const,
  detail: (id: string) => ['product-requests', 'detail', id] as const,
  options: ['product-requests', 'options'] as const
};
