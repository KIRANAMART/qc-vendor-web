export const locationKeys = {
  all: ['locations'] as const,
  list: ['locations', 'list'] as const,
  detail: (id: string) => ['locations', 'detail', id] as const
};
