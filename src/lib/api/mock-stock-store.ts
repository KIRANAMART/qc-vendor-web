// What the mock stock API keeps next to the listings (AUTH_MODE=mock, KAN-506): levels, the sold out
// mark, orders, the history and stock files. The number itself is `stock` in mock-catalog-store.ts.
import type { components } from '@kiranamart/api-vendor';
import type { MockListing } from './mock-catalog-store';

type Schemas = components['schemas'];
export type MockMovement = Schemas['VendorMovementResource'];
export type MockReserved = Schemas['VendorReservedResource'];

export interface MockStockInfo {
  low_at: number | null;
  sold_out: { at: string; by_name: string } | null;
  orders: MockReserved[];
  /** Newest first. */
  history: MockMovement[];
}

export interface MockGoods {
  id: string;
  listingId: string;
  pieces: number;
  key: string;
  added_at: string;
  added_by_name: string;
  sold_again: boolean;
  undone: boolean;
}

type File = Schemas['StockFileResource'];

export interface MockStockFile extends File {
  vendorId: string;
  /** As it was sent. */
  text: string | null;
  lines: (Schemas['StockFileRowResource'] & { listingId: string | null })[];
  /** When the "worker" took it, in ms. */
  since: number;
}

interface MockStockState {
  /** By listing id. */
  info: Map<string, MockStockInfo>;
  goods: MockGoods[];
  files: MockStockFile[];
  /** How long checking and saving a file takes. */
  workMs: number;
  nextId: number;
}

const FIRST_COUNT = '2026-12-06T02:30:00.000Z';
const CASHIER = 'Sunita Sharma';

/** Sizes of Sharma Kirana in Jayanagar and what is special about them. */
const LEVELS: Record<string, number> = {
  toned_milk_1: 20,
  toned_milk_2: 10,
  sona_masoori_1: 60,
  cumin_1: 45,
  tomato_1: 50
};
const SOLD_OUT = new Set(['ginger_biscuits_1']);
/** Pieces per order; "all" of maida_1 are promised. */
const ORDERS: Record<string, number[] | 'all'> = {
  toned_milk_1: [6, 2],
  cumin_1: [2, 1],
  maida_1: 'all'
};

const movement = (
  id: string,
  pieces: number,
  left: number,
  at: string,
  more: Partial<MockMovement>
): MockMovement => ({
  id,
  type: 'adjust',
  source: 'by_hand',
  pieces,
  on_hand_after: left,
  number: null,
  file_name: null,
  store_name: null,
  by_name: CASHIER,
  at,
  ...more
});

function seedInfo({ id, sizeId, stock, locationId }: MockListing): MockStockInfo {
  const special = locationId === 'loc_jayanagar';
  const wanted = special ? ORDERS[sizeId] : undefined;
  const promised = wanted === 'all' ? [stock ?? 0] : (wanted ?? []);
  const history: MockMovement[] = [];
  if (stock !== null && stock > 0) {
    if (special && sizeId === 'toned_milk_1') {
      const order = { type: 'sale', source: 'order', by_name: null } as const;
      history.push(
        movement(`${id}_5`, -2, stock, '2026-12-21T04:42:00.000Z', {
          ...order,
          number: 'QC-BLR-26122100041'
        }),
        movement(`${id}_4`, -1, stock + 2, '2026-12-21T04:10:00.000Z', {
          ...order,
          number: 'QC-BLR-26122100033'
        }),
        movement(`${id}_3`, 48, stock + 3, '2026-12-21T01:35:00.000Z', {
          type: 'receive',
          source: 'new_goods'
        }),
        movement(`${id}_2`, -3, stock - 45, '2026-12-20T16:20:00.000Z', {}),
        movement(`${id}_1`, stock - 42, stock - 42, FIRST_COUNT, {
          source: 'file',
          number: 'SF-000009',
          file_name: 'stock-jayanagar.csv'
        })
      );
    } else {
      const store = locationId === null;
      history.push(
        movement(`${id}_1`, stock, stock, FIRST_COUNT, {
          ...(store && { source: 'store', by_name: null, store_name: 'Indiranagar' })
        })
      );
    }
  }
  return {
    low_at: special ? (LEVELS[sizeId] ?? null) : sizeId === 'toned_milk_1' ? 45 : null,
    sold_out:
      special && SOLD_OUT.has(sizeId) ? { at: '2026-12-21T04:42:00.000Z', by_name: CASHIER } : null,
    orders: promised.map((pieces, i) => ({
      kind: i === 0 ? 'order' : 'payment',
      number: `QC-BLR-2612210005${i + 1}`,
      pieces,
      since: `2026-12-21T0${5 - i}:04:00.000Z`
    })),
    history
  };
}

const NO_COUNTS = {
  change: 0,
  up: 0,
  down: 0,
  first: 0,
  sold_out: 0,
  sell_again: 0,
  levels: 0,
  unchanged: 0,
  left_out: 0,
  look_again: 0,
  out_after: 0,
  saved: 0
};
export const mockCounts = (counts: Partial<typeof NO_COUNTS> = {}) => ({ ...NO_COUNTS, ...counts });

const oldFile = (
  number: number,
  location: MockStockFile['location'],
  file_name: string,
  at: string,
  more: Partial<MockStockFile>
): MockStockFile => ({
  id: `sf_${number}`,
  number: `SF-${String(number).padStart(6, '0')}`,
  vendorId: 'v_sharma',
  location,
  file_name,
  status: 'saved',
  waits_for: null,
  rows: 0,
  counts: mockCounts(),
  problem: null,
  has_file: false,
  has_error_file: false,
  created_by_name: CASHIER,
  created_at: at,
  checked_at: at,
  started_at: at,
  finished_at: at,
  text: null,
  lines: [],
  since: 0,
  ...more
});

const JAYANAGAR = { id: 'loc_jayanagar', name: 'Jayanagar 4th Block' };
const JP_NAGAR = { id: 'loc_jpnagar', name: 'JP Nagar' };

const seed = (): MockStockState => ({
  info: new Map(),
  goods: [],
  files: [
    oldFile(9, JAYANAGAR, 'stock-jayanagar.csv', '2026-12-06T02:30:00.000Z', {
      rows: 27,
      counts: mockCounts({ saved: 27, first: 27, up: 27 })
    }),
    oldFile(10, JP_NAGAR, 'stock-jp-nagar.csv', '2026-12-14T06:41:00.000Z', {
      status: 'cancelled',
      rows: 4,
      started_at: null,
      created_by_name: 'Ramesh Sharma',
      counts: mockCounts({ change: 3, up: 3, unchanged: 1 })
    })
  ],
  workMs: 1500,
  nextId: 11
});

const globalState = globalThis as unknown as { qcStockMock?: MockStockState };

export function mockStockState(): MockStockState {
  globalState.qcStockMock ??= seed();
  return globalState.qcStockMock;
}

export function mockStockInfo(listing: MockListing): MockStockInfo {
  const { info } = mockStockState();
  const known = info.get(listing.id) ?? seedInfo(listing);
  info.set(listing.id, known);
  return known;
}

/** For Products: marked by hand, whatever the number says. */
export const isSoldOut = (listing: MockListing) => mockStockInfo(listing).sold_out !== null;

export function resetMockStock(): void {
  // Tests don't wait for a worker.
  globalState.qcStockMock = { ...seed(), workMs: 0 };
}
