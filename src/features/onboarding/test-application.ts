// Test data only: a complete application, changed per test.
import type { ApplicationFile, DocumentType, OwnApplication } from './types';

export const testFile = (type: DocumentType, extra: Partial<ApplicationFile> = {}) =>
  ({
    id: `doc_${type}`,
    type,
    file_name: `${type}.pdf`,
    mime_type: 'application/pdf',
    size_bytes: 860_160,
    uploaded_at: '2026-12-20T05:30:00Z',
    ...extra
  }) satisfies ApplicationFile;

export function testApplication(extra: Partial<OwnApplication> = {}): OwnApplication {
  const required: DocumentType[] = [
    'gst_certificate',
    'pan_card',
    'fssai_licence',
    'bank_proof',
    'address_proof'
  ];
  return {
    id: 'app_1',
    number: null,
    status: 'draft',
    submit_count: 0,
    submitted_at: null,
    decided_at: null,
    saved_at: '2026-12-20T05:12:00Z',
    next_step: 'review',
    complete_steps: ['business', 'owner', 'documents', 'bank'],
    business: {
      shop_name: 'Sri Lakshmi Stores',
      legal_name: 'Sri Lakshmi Stores',
      business_type: 'proprietorship',
      city_id: 'city_blr',
      city_name: 'Bengaluru',
      building_street: '18, 4th Cross',
      area: 'Jayanagar',
      pincode: '560011',
      sells: ['grocery'],
      delivery_mode: 'own_delivery'
    },
    owner: {
      owner_name: 'Lakshmi Rao',
      owner_phone: '+919800000101',
      owner_email: 'lr@example.com'
    },
    documents: {
      gstin: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F',
      fssai_number: '11226999000123',
      fssai_valid_until: '2099-06-30',
      address_proof_type: 'electricity_bill',
      drug_licence_number: null,
      drug_licence_valid_until: null
    },
    bank: {
      bank_account_name: 'Lakshmi Rao',
      bank_account_number: '••••••••4321',
      bank_ifsc: 'TEST0000000'
    },
    required_files: required,
    files: required.map((type) => testFile(type)),
    open_items: [],
    requested_changes: [],
    reject_reason: null,
    history: [],
    ...extra
  };
}
