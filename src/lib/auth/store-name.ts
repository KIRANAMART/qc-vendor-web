// Store name for the header. The /vendor/v1 profile only has the vendor id until the vendor
// module (VND epic) adds store details; the mock data has names so the header looks real.
import { MOCK_VENDOR_NAMES } from './adapters/mock-store';
import { getAuthMode } from './config';

export function storeNameFor(vendorId: string): string | null {
  return getAuthMode() === 'mock' ? (MOCK_VENDOR_NAMES[vendorId] ?? null) : null;
}
