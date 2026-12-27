import { useSyncExternalStore } from 'react';

// Stands in for next/navigation in component tests: an address that really changes.
//   vi.mock('next/navigation', () => import('../../test-navigation'));
let address = '/products';
let visited: string[] = [];
const listeners = new Set<() => void>();

export function goTo(href: string) {
  address = href;
  visited.push(href);
  listeners.forEach((listener) => listener());
}
export function startAt(href: string) {
  address = href;
  visited = [];
}
export const currentAddress = () => address;
export const visitedAddresses = () => visited;

const router = { push: goTo, replace: goTo };
const useAddress = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => address
  );
export const useRouter = () => router;
export const usePathname = () => useAddress().split('?')[0];
export const useSearchParams = () => new URLSearchParams(useAddress().split('?')[1] ?? '');
