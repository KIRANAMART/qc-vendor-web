import type { ChangeItem, OwnApplication, RequestedChange } from '../types';
import type { Choice } from '@/config/business-labels';
import { DOCUMENTS } from './documents';

type Label<T extends string> = Record<T, string>;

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
