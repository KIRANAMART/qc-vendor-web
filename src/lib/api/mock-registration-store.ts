// In-memory vendor applications for AUTH_MODE=mock (KAN-320). Never used with APP_ENV=production.
// The SMS code is always 123456. Any new mobile starts an empty application; these exist already:
//   98000 00101 Lakshmi, not finished (next: Documents)   98000 00104 approved
//   98000 00102 changes requested: FSSAI and bank proof   98000 00105 rejected
//   98000 00103 submitted                                 98000 00106 changes requested: shop address
//   98000 00107 everything filled in, not submitted
// Mobiles with a vendor login (mock-store.ts, e.g. 98450 12101) are told to sign in.
import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];
type Application = Schemas['OwnApplicationResource'];
type DocumentType = Schemas['DocumentType'];

export const MOCK_CODE = '123456';
export const MOCK_CITIES: Schemas['CityOptionResource'][] = [
  { id: 'city_blr', name: 'Bengaluru', state: 'Karnataka', status: 'live' },
  { id: 'city_hyd', name: 'Hyderabad', state: 'Telangana', status: 'live' },
  { id: 'city_mys', name: 'Mysuru', state: 'Karnataka', status: 'coming_soon' }
];

export interface MockApplication extends Omit<
  Application,
  'complete_steps' | 'next_step' | 'open_items' | 'required_files' | 'bank'
> {
  bank: Application['bank'];
  /** Not masked, never sent to the browser. */
  accountNumber: string | null;
}

export interface MockRegistrationState {
  applications: MockApplication[];
  /** Token -> mobile. */
  sessions: Map<string, string>;
  codes: Map<string, { sentAt: number; wrong: number; lockedUntil: number }>;
  uploads: Map<string, { applicationId: string; type: DocumentType; name: string }>;
  /** Upload id or document id -> the file. */
  bytes: Map<string, Uint8Array<ArrayBuffer>>;
  nextId: number;
}

const at = (day: number, time: string) => `2026-12-${day}T${time}:00+05:30`;
const SAMPLE_PDF = new TextEncoder().encode(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'
);

export function emptyApplication(id: string, phone: string, now: string): MockApplication {
  return {
    id,
    number: null,
    status: 'draft',
    submit_count: 0,
    submitted_at: null,
    saved_at: now,
    business: {
      shop_name: null,
      legal_name: null,
      business_type: null,
      city_id: null,
      city_name: null,
      building_street: null,
      area: null,
      pincode: null,
      sells: [],
      delivery_mode: null
    },
    owner: { owner_name: null, owner_phone: phone, owner_email: null },
    documents: {
      gstin: null,
      pan: null,
      fssai_number: null,
      fssai_valid_until: null,
      address_proof_type: null,
      drug_licence_number: null,
      drug_licence_valid_until: null
    },
    bank: { bank_account_name: null, bank_account_number: null, bank_ifsc: null },
    accountNumber: null,
    files: [],
    requested_changes: [],
    reject_reason: null,
    decided_at: null,
    history: []
  };
}

const decided = (app: MockApplication, status: Application['status'], changes = 0) => {
  app.status = status;
  const happened_at = at(21, '16:05');
  app.history.unshift({ status, submit_count: 1, changes_count: changes, happened_at });
  if (changes === 0) app.decided_at = happened_at;
};

function seed(): MockRegistrationState {
  const state: MockRegistrationState = {
    applications: [],
    sessions: new Map(),
    codes: new Map(),
    uploads: new Map(),
    bytes: new Map(),
    nextId: 1
  };
  const lakshmi = (phone: string): MockApplication => {
    const app = emptyApplication(`app_${state.nextId++}`, `+91${phone}`, at(20, '10:42'));
    app.business = {
      shop_name: 'Sri Lakshmi Stores',
      legal_name: 'Sri Lakshmi Stores',
      business_type: 'proprietorship',
      city_id: 'city_blr',
      city_name: 'Bengaluru',
      building_street: '18, 4th Cross',
      area: 'Jayanagar',
      pincode: '560011',
      sells: ['grocery', 'dairy', 'frozen'],
      delivery_mode: 'own_delivery'
    };
    app.owner.owner_name = 'Lakshmi Rao';
    app.owner.owner_email = 'lakshmi@example.com';
    state.applications.push(app);
    return app;
  };
  const complete = (app: MockApplication) => {
    app.documents = {
      ...app.documents,
      gstin: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F',
      fssai_number: '11226999000123',
      fssai_valid_until: '2028-06-30',
      address_proof_type: 'electricity_bill'
    };
    app.accountNumber = '000012344321';
    app.bank = {
      bank_account_name: 'Lakshmi Rao',
      bank_account_number: null,
      bank_ifsc: 'TEST0000000'
    };
    const files: [DocumentType, string, number][] = [
      ['gst_certificate', 'gst-certificate.pdf', 839_680],
      ['pan_card', 'pan-card.pdf', 1_468_006],
      ['fssai_licence', 'fssai-licence.pdf', 2_202_009],
      ['bank_proof', 'cancelled-cheque.pdf', 1_258_291],
      ['address_proof', 'electricity-bill.pdf', 655_360]
    ];
    app.files = files.map(([type, file_name, size_bytes]) => {
      const id = `doc_${state.nextId++}`;
      state.bytes.set(id, SAMPLE_PDF);
      return {
        id,
        type,
        file_name,
        mime_type: 'application/pdf',
        size_bytes,
        uploaded_at: at(20, '11:05')
      };
    });
    return app;
  };
  const submitted = (phone: string, number: string) => {
    const app = complete(lakshmi(phone));
    app.number = number;
    app.status = 'submitted';
    app.submit_count = 1;
    app.submitted_at = at(20, '11:20');
    app.history = [
      { status: 'submitted', submit_count: 1, changes_count: 0, happened_at: at(20, '11:20') }
    ];
    return app;
  };

  lakshmi('9800000101');
  const files = submitted('9800000102', 'VA-000131');
  files.requested_changes = [
    {
      item: 'fssai_licence',
      reason: 'details_do_not_match',
      message: 'The licence shows your old shop address.',
      fixed: false
    },
    {
      item: 'bank_proof',
      reason: 'unreadable',
      message: 'Account number is cut off in the photo.',
      fixed: false
    }
  ];
  decided(files, 'changes_requested', 2);
  submitted('9800000103', 'VA-000132');
  decided(submitted('9800000104', 'VA-000133'), 'approved');
  const rejected = submitted('9800000105', 'VA-000134');
  rejected.reject_reason = 'fake_document';
  decided(rejected, 'rejected');
  const address = submitted('9800000106', 'VA-000135');
  address.requested_changes = [
    {
      item: 'shop_address',
      reason: 'other',
      message: 'Please add the shop number as it is on your electricity bill.',
      fixed: false
    }
  ];
  decided(address, 'changes_requested', 1);
  complete(lakshmi('9800000107'));
  return state;
}

const globalState = globalThis as unknown as { qcVendorRegistrationMock?: MockRegistrationState };

export function mockRegistrationState(): MockRegistrationState {
  globalState.qcVendorRegistrationMock ??= seed();
  return globalState.qcVendorRegistrationMock;
}

/** Tests only. */
export function resetMockRegistration(): void {
  globalState.qcVendorRegistrationMock = seed();
}
