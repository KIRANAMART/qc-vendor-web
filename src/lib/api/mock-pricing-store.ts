// What the mock pricing API keeps next to the listings (AUTH_MODE=mock, KAN-445): who changed a price
// and when, and the requests for a new MRP. The price itself is in mock-catalog-store.ts.
import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];

export interface MockPriceInfo {
  version: number;
  changed_at: string;
  changed_by_name: string | null;
  /** Newest first. */
  history: Schemas['OwnPriceChangeResource'][];
}

export type MockMrpRequest = Schemas['OwnMrpRequestResource'] & { vendorId: string };

interface MockPricingState {
  /** By listing id. */
  info: Map<string, MockPriceInfo>;
  requests: MockMrpRequest[];
  nextId: number;
}

const seed = (): MockPricingState => ({
  info: new Map(),
  requests: [
    {
      id: 'mr_1',
      number: 'MR-000031',
      vendorId: 'v_sharma',
      pack_size_id: 'instant_coffee_2',
      old_mrp_paise: 27_000,
      mrp_paise: 28_500,
      status: 'rejected',
      reject_reason: 'Photo is not readable',
      message: 'Please send a sharp photo of the price on the pack.',
      sent_at: '2026-12-18T05:30:00.000Z',
      sent_by_name: 'Sunita Sharma',
      decided_at: '2026-12-19T09:10:00.000Z'
    }
  ],
  nextId: 32
});

const globalState = globalThis as unknown as { qcPricingMock?: MockPricingState };

export function mockPricingState(): MockPricingState {
  globalState.qcPricingMock ??= seed();
  return globalState.qcPricingMock;
}

export function resetMockPricing(): void {
  globalState.qcPricingMock = undefined;
}
