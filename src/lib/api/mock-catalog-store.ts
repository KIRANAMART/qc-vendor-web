// In-memory catalog, listings and product requests of the mock vendors (AUTH_MODE=mock, KAN-377).
// Made-up products and brands. Rules and answers: mock-catalog.ts and mock-product-requests.ts.
import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];
export type Category = Schemas['ShopCategoryResource'];
export type Brand = NonNullable<Schemas['CatalogProductResource']['brand']>;

export interface MockSize {
  id: string;
  label: string;
  detail: string | null;
  mrp_paise: number;
  barcode: string | null;
}

export interface MockProduct {
  id: string;
  number: string;
  name: string;
  brand: Brand | null;
  category_id: string;
  sold_as: Schemas['SoldAs'];
  sizes: MockSize[];
  attributes: { name: string; display: string }[];
  /** Taken out of the catalog by our staff. */
  hidden: boolean;
}

export interface MockListing {
  id: string;
  vendorId: string;
  productId: string;
  sizeId: string;
  /** Null: the stock is in our dark stores. */
  locationId: string | null;
  price_paise: number | null;
  stock: number | null;
  paused: { at: string; userId: string; name: string } | null;
  open_orders: number;
  added_at: string;
}

export interface MockRequest extends Omit<
  Schemas['OwnProductRequestResource'],
  'listings' | 'can_send_again' | 'category' | 'product'
> {
  vendorId: string;
  category_id: string;
  productId: string | null;
}

interface MockCatalogState {
  products: MockProduct[];
  listings: MockListing[];
  requests: MockRequest[];
  /** Photos that were started, by id: the size the browser announced. */
  uploads: Map<string, { vendorId: string; file_name: string; size: number; ready: boolean }>;
  nextId: number;
}

/** Which product group a top category belongs to; null = nobody registers for it here. */
export const MOCK_GROUPS: Record<string, Schemas['ProductGroup'] | null> = {
  staples: 'grocery',
  snacks: 'grocery',
  produce: 'fruits_vegetables',
  milk: 'dairy',
  medicines: 'basic_medicines',
  home: null
};

const top = (id: string, name: string): Category => ({
  id,
  parent_id: null,
  name,
  path: [name],
  holds_products: false,
  food: id !== 'medicines' && id !== 'home',
  medicine: id === 'medicines'
});
const below = (parent: Category, id: string, name: string): Category => ({
  ...parent,
  id,
  parent_id: parent.id,
  name,
  path: [...parent.path, name],
  holds_products: true
});

const staples = top('staples', 'Atta and rice');
const snacks = top('snacks', 'Snacks and drinks');
const produce = top('produce', 'Fruits and vegetables');
const milk = top('milk', 'Milk and dairy');
const medicines = top('medicines', 'Basic medicines');
const home = top('home', 'Home and cleaning');

export const MOCK_CATEGORIES: Category[] = [
  staples,
  below(staples, 'flours', 'Flours'),
  below(staples, 'rice', 'Rice'),
  below(staples, 'spices', 'Spices'),
  snacks,
  below(snacks, 'biscuits', 'Biscuits'),
  below(snacks, 'coffee_tea', 'Coffee and tea'),
  produce,
  below(produce, 'vegetables', 'Vegetables'),
  below(produce, 'fruits', 'Fruits'),
  milk,
  below(milk, 'fresh_milk', 'Fresh milk'),
  below(milk, 'curd_butter', 'Curd and butter'),
  medicines,
  below(medicines, 'cough_cold', 'Cough and cold'),
  home,
  below(home, 'cleaners', 'Cleaners')
];

export const topOf = (categoryId: string): Category => {
  let category = MOCK_CATEGORIES.find(({ id }) => id === categoryId)!;
  while (category.parent_id) {
    const { parent_id } = category;
    category = MOCK_CATEGORIES.find(({ id }) => id === parent_id)!;
  }
  return category;
};

const brand = (
  id: string,
  name: string,
  price_rule: Brand['price_rule'] = 'up_to_mrp',
  max_discount_percent: number | null = null
): Brand => ({ id, name, price_rule, max_discount_percent });

const HILL = brand('hill_farm', 'Hill Farm');
const SUNRISE = brand('sunrise', 'Sunrise Spices', 'max_discount', 10);
const NANDI = brand('nandi', 'Nandi Dairy', 'mrp_only');
const COORG = brand('coorg', 'Coorg Estate');
const CRUNCH = brand('crunch', 'Crunch House');

/** 13 digits from the row number, with the right check digit. */
export function mockBarcode(row: number): string {
  const body = `890100${String(row).padStart(6, '0')}`;
  const sum = [...body].reduce((all, digit, i) => all + Number(digit) * (i % 2 === 1 ? 3 : 1), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

type Row = [
  id: string,
  name: string,
  brand: Brand | null,
  category: string,
  sizes: [label: string, rupees: number, detail?: string][]
];

const ROWS: Row[] = [
  [
    'wheat_atta',
    'Whole Wheat Atta',
    HILL,
    'flours',
    [
      ['1 kg', 58],
      ['5 kg', 245],
      ['10 kg', 465]
    ]
  ],
  [
    'besan',
    'Besan',
    HILL,
    'flours',
    [
      ['500 g', 62],
      ['1 kg', 118]
    ]
  ],
  [
    'maida',
    'Maida',
    HILL,
    'flours',
    [
      ['500 g', 34],
      ['1 kg', 62]
    ]
  ],
  ['rice_flour', 'Rice Flour', HILL, 'flours', [['500 g', 45]]],
  [
    'sona_masoori',
    'Sona Masoori Rice',
    HILL,
    'rice',
    [
      ['1 kg', 72],
      ['5 kg', 340]
    ]
  ],
  [
    'basmati',
    'Basmati Rice',
    HILL,
    'rice',
    [
      ['1 kg', 165],
      ['5 kg', 790]
    ]
  ],
  [
    'turmeric',
    'Turmeric Powder',
    SUNRISE,
    'spices',
    [
      ['100 g', 38],
      ['200 g', 72]
    ]
  ],
  [
    'chilli',
    'Red Chilli Powder',
    SUNRISE,
    'spices',
    [
      ['100 g', 52],
      ['200 g', 98]
    ]
  ],
  ['cumin', 'Cumin Seeds', SUNRISE, 'spices', [['100 g', 64]]],
  ['pepper', 'Black Pepper', SUNRISE, 'spices', [['50 g', 78]]],
  [
    'cashew_biscuits',
    'Cashew Biscuits',
    CRUNCH,
    'biscuits',
    [
      ['75 g', 20],
      ['200 g', 45],
      ['600 g', 120]
    ]
  ],
  ['oat_biscuits', 'Oat Biscuits', CRUNCH, 'biscuits', [['150 g', 40]]],
  ['ginger_biscuits', 'Ginger Biscuits', CRUNCH, 'biscuits', [['150 g', 35]]],
  ['green_tea', 'Green Tea', COORG, 'coffee_tea', [['100 g', 160]]],
  [
    'instant_coffee',
    'Instant Coffee',
    COORG,
    'coffee_tea',
    [
      ['50 g', 145],
      ['100 g', 270]
    ]
  ],
  [
    'onion',
    'Onion',
    null,
    'vegetables',
    [
      ['1 kg', 42],
      ['2 kg', 80]
    ]
  ],
  [
    'tomato',
    'Tomato',
    null,
    'vegetables',
    [
      ['500 g', 18],
      ['1 kg', 34]
    ]
  ],
  ['potato', 'Potato', null, 'vegetables', [['1 kg', 36]]],
  ['banana', 'Banana, Robusta', null, 'fruits', [['6 pieces', 40]]],
  ['apple', 'Apple, Shimla', null, 'fruits', [['4 pieces', 120]]],
  [
    'toned_milk',
    'Toned Milk',
    NANDI,
    'fresh_milk',
    [
      ['500 ml', 28],
      ['1 l', 56]
    ]
  ],
  [
    'flavoured_milk',
    'Flavoured Milk',
    NANDI,
    'fresh_milk',
    [
      ['180 ml', 25, 'Kesar'],
      ['180 ml', 25, 'Mango'],
      ['180 ml', 25, 'Rose'],
      ['1 l', 120, 'Kesar']
    ]
  ],
  [
    'curd',
    'Curd',
    NANDI,
    'curd_butter',
    [
      ['400 g', 35],
      ['1 kg', 80]
    ]
  ],
  [
    'butter',
    'Butter, Salted',
    NANDI,
    'curd_butter',
    [
      ['100 g', 58],
      ['500 g', 275]
    ]
  ],
  ['paneer', 'Paneer', NANDI, 'curd_butter', [['200 g', 90]]],
  ['cough_drops', 'Herbal Cough Drops', null, 'cough_cold', [['20 pieces', 40]]],
  ['floor_cleaner', 'Floor Cleaner, Lemon', null, 'cleaners', [['1 l', 180]]]
];

export const LOOSE_CATEGORIES = new Set(['vegetables', 'fruits']);

function products(): MockProduct[] {
  let sizeRow = 0;
  return ROWS.map(([id, name, by, category_id, sizes], i) => {
    const loose = LOOSE_CATEGORIES.has(category_id);
    const chilled = topOf(category_id).id === 'milk';
    return {
      id,
      number: `PR-${String(i + 101).padStart(6, '0')}`,
      name,
      brand: by,
      category_id,
      sold_as: loose ? 'loose' : 'packed',
      sizes: sizes.map(([label, rupees, detail], position) => ({
        id: `${id}_${position + 1}`,
        label,
        detail: detail ?? null,
        mrp_paise: rupees * 100,
        barcode: loose ? null : mockBarcode(++sizeRow)
      })),
      attributes: [
        ...(topOf(category_id).food ? [{ name: 'Food type', display: 'Veg' }] : []),
        { name: 'Storage', display: chilled ? 'Chilled' : 'Room temperature' },
        { name: 'Shelf life', display: chilled ? '15 days' : '180 days' },
        { name: 'Country of origin', display: 'India' }
      ],
      hidden: id === 'rice_flour'
    };
  });
}

const SEEDED_AT = '2026-12-05T05:30:00.000Z';
const RAMESH = { userId: 'vu_1', name: 'Ramesh Sharma' };

type Seed = Partial<Pick<MockListing, 'price_paise' | 'stock' | 'paused' | 'open_orders'>>;
/** Size ids that Sharma Kirana does not sell in Jayanagar, so the catalog has something to add. */
const NOT_ADDED =
  /^(flavoured_milk|apple|oat_biscuits|basmati|wheat_atta_1|wheat_atta_3|pepper|butter)/;
const SPECIAL: Record<string, Seed> = {
  toned_milk_1: { stock: 60, open_orders: 2 },
  toned_milk_2: { stock: 0 },
  onion_1: { paused: { at: '2026-12-20T05:00:00.000Z', ...RAMESH } },
  curd_2: { paused: { at: '2026-12-21T05:00:00.000Z', userId: 'vu_2', name: 'Sunita Sharma' } },
  turmeric_1: { price_paise: null, stock: null },
  green_tea_1: { stock: null },
  wheat_atta_2: { price_paise: 23_900 }
};

function listings(all: MockProduct[]): MockListing[] {
  const list: MockListing[] = [];
  const add = (vendorId: string, locationId: string | null, size: MockSize, productId: string) => {
    const row = list.length;
    list.push({
      id: `ls_${row + 1}`,
      vendorId,
      productId,
      sizeId: size.id,
      locationId,
      price_paise: size.mrp_paise,
      stock: 6 + ((row * 7) % 40),
      paused: null,
      open_orders: 0,
      added_at: SEEDED_AT,
      ...(locationId === 'loc_jayanagar' ? SPECIAL[size.id] : {})
    });
  };
  const sellable = all.filter(({ category_id }) =>
    ['grocery', 'fruits_vegetables', 'dairy'].includes(MOCK_GROUPS[topOf(category_id).id] ?? '')
  );
  for (const { id, sizes } of sellable) {
    for (const size of sizes) {
      if (!NOT_ADDED.test(size.id)) add('v_sharma', 'loc_jayanagar', size, id);
      if (/^(toned_milk_1|onion_1|wheat_atta_2|besan_1)$/.test(size.id)) {
        add('v_sharma', 'loc_jpnagar', size, id);
      }
      if (/^(toned_milk|curd|onion)/.test(size.id)) add('v_dark', null, size, id);
    }
  }
  return list;
}

/** A small drawn picture, so the screens don't need a storage. */
export const mockPicture = (letter: string, tone = '%23dfeee3') =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='${tone}'/%3E%3Crect x='22' y='14' width='36' height='52' rx='5' fill='%23ffffff' stroke='%236b7f72' stroke-width='2'/%3E%3Ctext x='40' y='47' font-family='sans-serif' font-size='20' text-anchor='middle' fill='%23334d3d'%3E${letter}%3C/text%3E%3C/svg%3E`;

export const mockPhoto = (
  id: string,
  kind: MockRequest['photos'][number]['kind']
): MockRequest['photos'][number] => ({
  id,
  kind,
  file_name: `${kind}.jpg`,
  url: mockPicture(kind === 'back' ? 'L' : 'F', '%23f3ead7'),
  width: 1600,
  height: 1600
});

function request(
  number: number,
  name: string,
  sizes: [size: number, unit: 'g' | 'kg' | 'ml' | 'l', rupees: number][],
  sentAt: string,
  more: Partial<MockRequest> = {}
): MockRequest {
  const id = `req_${number}`;
  return {
    id,
    number: `NP-${String(number).padStart(6, '0')}`,
    vendorId: 'v_sharma',
    status: 'waiting',
    name,
    brand_name: 'Hill Farm',
    unbranded: false,
    category_id: 'flours',
    attributes: [],
    sold_as: 'packed',
    food_type: 'veg',
    storage: 'room_temperature',
    shelf_life: 180,
    country_of_origin: 'in',
    label: {
      maker: 'Hill Farm Foods, 8 Mill Road, Solan 173212',
      care: 'care@example.com',
      fssai: '10012000000017',
      ingredients: null
    },
    sizes: sizes.map(([size, unit, rupees], i) => ({
      id: `${id}_s${i + 1}`,
      size,
      unit,
      label: `${size} ${unit}`,
      mrp_paise: rupees * 100,
      barcode: mockBarcode(number * 10 + i),
      became: null
    })),
    photos: [mockPhoto(`${id}_front`, 'front'), mockPhoto(`${id}_back`, 'back')],
    location_ids: ['loc_jayanagar', 'loc_jpnagar'],
    vendor_note: null,
    sent_at: sentAt,
    sent_by: 'Ramesh Sharma',
    decided_at: null,
    decision: null,
    reject_reason: null,
    message: null,
    withdrawn_at: null,
    withdrawn_by: null,
    productId: null,
    previous: null,
    next: null,
    ...more
  };
}

function requests(): MockRequest[] {
  const curd = request(
    199,
    'Set curd',
    [
      [400, 'g', 35],
      [1, 'kg', 80]
    ],
    '2026-12-12T06:00:00.000Z',
    {
      status: 'approved',
      decision: 'added_to_existing',
      decided_at: '2026-12-13T05:32:00.000Z',
      category_id: 'curd_butter',
      brand_name: 'Nandi Dairy',
      storage: 'chilled',
      shelf_life: 15,
      location_ids: ['loc_jayanagar'],
      productId: 'curd'
    }
  );
  curd.sizes[0].became = { pack_size_id: 'curd_1', label: '400 g', new: false };
  curd.sizes[1].became = { pack_size_id: 'curd_2', label: '1 kg', new: true };
  const tea = request(206, 'Green tea', [[100, 'g', 160]], '2026-12-15T04:10:00.000Z', {
    status: 'approved',
    decision: 'new_product',
    decided_at: '2026-12-16T05:32:00.000Z',
    category_id: 'coffee_tea',
    brand_name: 'Coorg Estate',
    location_ids: ['loc_jayanagar'],
    productId: 'green_tea'
  });
  tea.sizes[0].became = { pack_size_id: 'green_tea_1', label: '100 g', new: true };
  return [
    request(
      224,
      'Ragi flour',
      [
        [500, 'g', 48],
        [1, 'kg', 89]
      ],
      '2026-12-22T04:10:00.000Z'
    ),
    request(220, 'Filter coffee', [[200, 'g', 180]], '2026-12-21T11:35:00.000Z', {
      category_id: 'coffee_tea',
      brand_name: 'Coorg Estate',
      sent_by: 'Sunita Sharma'
    }),
    request(218, 'Jeera rice mix', [[250, 'g', 95]], '2026-12-19T04:10:00.000Z', {
      status: 'rejected',
      decision: 'rejected',
      decided_at: '2026-12-20T04:45:00.000Z',
      category_id: 'rice',
      reject_reason: 'photos_not_usable',
      message:
        'The back photo is blurred. Please send a sharp one, so we can read the maker and the licence.'
    }),
    tea,
    curd,
    request(195, 'Rose syrup', [[750, 'ml', 140]], '2026-12-10T04:10:00.000Z', {
      status: 'withdrawn',
      category_id: 'coffee_tea',
      brand_name: null,
      unbranded: true,
      withdrawn_at: '2026-12-10T08:00:00.000Z',
      withdrawn_by: 'Ramesh Sharma'
    }),
    request(190, 'Homemade mango pickle', [[400, 'g', 150]], '2026-12-08T04:10:00.000Z', {
      status: 'rejected',
      decision: 'rejected',
      decided_at: '2026-12-09T04:18:00.000Z',
      category_id: 'spices',
      brand_name: null,
      unbranded: true,
      label: { maker: null, care: null, fssai: null, ingredients: null },
      reject_reason: 'not_allowed_to_sell',
      message:
        "The jar has no maker name and no FSSAI licence. Food without them can't be sold here."
    })
  ];
}

function seed(): MockCatalogState {
  const all = products();
  return {
    products: all,
    listings: listings(all),
    requests: requests(),
    uploads: new Map(),
    nextId: 1000
  };
}

const globalState = globalThis as unknown as { qcCatalogMock?: MockCatalogState };

export function mockCatalogState(): MockCatalogState {
  globalState.qcCatalogMock ??= seed();
  return globalState.qcCatalogMock;
}

/** Tests only: start again from the seeded catalog. */
export function resetMockCatalog(): void {
  globalState.qcCatalogMock = seed();
}
