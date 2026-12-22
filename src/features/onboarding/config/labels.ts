import type { ChangeItem, OwnApplication, ProductGroup, RequestedChange } from '../types';
import { DOCUMENTS } from './documents';

type Label<T extends string> = Record<T, string>;
type Choice = { value: string; label: string; description?: string };

export const BUSINESS_TYPES: Label<NonNullable<OwnApplication['business']['business_type']>> = {
  proprietorship: 'Proprietorship',
  partnership: 'Partnership',
  llp: 'LLP',
  private_limited: 'Private limited',
  other: 'Other'
};

export const PRODUCT_GROUPS: Label<ProductGroup> = {
  grocery: 'Grocery',
  fruits_vegetables: 'Fruits and vegetables',
  dairy: 'Dairy',
  frozen: 'Frozen',
  basic_medicines: 'Basic medicines'
};

export const DELIVERY_MODES: Label<NonNullable<OwnApplication['business']['delivery_mode']>> = {
  own_delivery: 'Own delivery',
  company_delivery: 'Company delivery',
  dark_store_stock: 'Dark store stock'
};

export const DELIVERY_CHOICES: Choice[] = [
  {
    value: 'own_delivery',
    label: DELIVERY_MODES.own_delivery,
    description: 'Your own riders deliver from your shop'
  },
  {
    value: 'company_delivery',
    label: DELIVERY_MODES.company_delivery,
    description: 'Our riders pick up from your shop, you pay for it'
  },
  {
    value: 'dark_store_stock',
    label: DELIVERY_MODES.dark_store_stock,
    description: 'You keep stock in our dark store, we deliver'
  }
];

export const ADDRESS_PROOFS: Label<NonNullable<OwnApplication['documents']['address_proof_type']>> =
  {
    electricity_bill: 'Electricity bill',
    rent_agreement: 'Rent agreement'
  };

/** What staff asked to change, as the title of its card. */
export const ITEM_TITLES: Label<ChangeItem> = {
  gst_certificate: DOCUMENTS.gst_certificate.title,
  pan_card: DOCUMENTS.pan_card.title,
  fssai_licence: DOCUMENTS.fssai_licence.title,
  bank_proof: DOCUMENTS.bank_proof.title,
  address_proof: DOCUMENTS.address_proof.title,
  drug_licence: DOCUMENTS.drug_licence.title,
  shop_name: 'Shop name',
  legal_name: 'Legal name',
  business_type: 'Business type',
  city: 'City',
  shop_address: 'Shop address',
  sells: 'What you sell',
  delivery_mode: 'Who delivers your orders',
  owner_name: "Owner's name",
  owner_email: "Owner's email"
};

export const CHANGE_REASONS: Label<RequestedChange['reason']> = {
  unreadable: 'Unreadable',
  expired: 'Expired',
  details_do_not_match: 'Details do not match',
  wrong_document: 'Wrong document',
  other: 'Other'
};

export const REJECT_REASONS: Label<NonNullable<OwnApplication['reject_reason']>> = {
  fake_document: 'Fake or altered document',
  not_eligible: 'Not eligible to sell',
  duplicate_application: 'Duplicate application',
  city_not_planned: 'City not planned',
  vendor_withdrew: 'You withdrew the application',
  other: 'Other'
};

/** For select fields. */
export const toChoices = (labels: Record<string, string>): Choice[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
