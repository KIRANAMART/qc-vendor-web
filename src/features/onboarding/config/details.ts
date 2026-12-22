import type { ChangeItem, SaveStep } from '../types';

/** Every detail a vendor types, under the name the API uses for it. */
export interface DetailValues {
  shop_name: string;
  legal_name: string;
  business_type: string;
  city_id: string;
  building_street: string;
  area: string;
  pincode: string;
  sells: string[];
  delivery_mode: string;
  owner_name: string;
  owner_email: string;
  gstin: string;
  pan: string;
  fssai_number: string;
  /** yyyy-mm-dd */
  fssai_valid_until: string;
  address_proof_type: string;
  drug_licence_number: string;
  drug_licence_valid_until: string;
  bank_account_name: string;
  bank_account_number: string;
  /** Typed twice; never saved. */
  bank_account_number_confirmation: string;
  bank_ifsc: string;
}

export type DetailName = keyof DetailValues;

/**
 * The details of each item staff can ask about, and the step that saves it. Same split as the
 * backend's ChangeItem. The registration steps and the "Changes requested" page are built from it.
 */
export const ITEMS: Record<ChangeItem, { step: SaveStep; details: DetailName[] }> = {
  shop_name: { step: 'business', details: ['shop_name'] },
  legal_name: { step: 'business', details: ['legal_name'] },
  business_type: { step: 'business', details: ['business_type'] },
  city: { step: 'business', details: ['city_id'] },
  shop_address: { step: 'business', details: ['building_street', 'area', 'pincode'] },
  sells: { step: 'business', details: ['sells'] },
  delivery_mode: { step: 'business', details: ['delivery_mode'] },
  owner_name: { step: 'owner', details: ['owner_name'] },
  owner_email: { step: 'owner', details: ['owner_email'] },
  gst_certificate: { step: 'documents', details: ['gstin'] },
  pan_card: { step: 'documents', details: ['pan'] },
  fssai_licence: { step: 'documents', details: ['fssai_number', 'fssai_valid_until'] },
  address_proof: { step: 'documents', details: ['address_proof_type'] },
  drug_licence: {
    step: 'documents',
    details: ['drug_licence_number', 'drug_licence_valid_until']
  },
  bank_proof: {
    step: 'bank',
    details: [
      'bank_account_name',
      'bank_account_number',
      'bank_account_number_confirmation',
      'bank_ifsc'
    ]
  }
};

export const detailsOf = (items: readonly ChangeItem[]): DetailName[] =>
  items.flatMap((item) => ITEMS[item].details);

export const itemsOfStep = (step: SaveStep): ChangeItem[] =>
  (Object.keys(ITEMS) as ChangeItem[]).filter((item) => ITEMS[item].step === step);
