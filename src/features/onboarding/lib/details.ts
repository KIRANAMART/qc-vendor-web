import { type DetailName, type DetailValues } from '../config/details';
import type { DocumentType, OwnApplication } from '../types';

/** The saved application as form values. The saved account number is masked, so its box starts empty. */
export function toDetailValues({
  business,
  owner,
  documents,
  bank
}: Pick<OwnApplication, 'business' | 'owner' | 'documents' | 'bank'>): DetailValues {
  return {
    shop_name: business.shop_name ?? '',
    legal_name: business.legal_name ?? '',
    business_type: business.business_type ?? '',
    city_id: business.city_id ?? '',
    building_street: business.building_street ?? '',
    area: business.area ?? '',
    pincode: business.pincode ?? '',
    sells: business.sells,
    delivery_mode: business.delivery_mode ?? '',
    owner_name: owner.owner_name ?? '',
    owner_email: owner.owner_email ?? '',
    gstin: documents.gstin ?? '',
    pan: documents.pan ?? '',
    fssai_number: documents.fssai_number ?? '',
    fssai_valid_until: documents.fssai_valid_until ?? '',
    address_proof_type: documents.address_proof_type ?? '',
    drug_licence_number: documents.drug_licence_number ?? '',
    drug_licence_valid_until: documents.drug_licence_valid_until ?? '',
    bank_account_name: bank.bank_account_name ?? '',
    bank_account_number: '',
    bank_account_number_confirmation: '',
    bank_ifsc: bank.bank_ifsc ?? ''
  };
}

/**
 * The body that saves these details: an empty box clears the detail. An empty account number is left
 * out, which keeps the saved one.
 */
export function toDetailsBody(names: readonly DetailName[], values: DetailValues) {
  const body: Partial<Record<DetailName, string | string[] | null>> = {};
  for (const name of names) {
    if (name.startsWith('bank_account_number') && values.bank_account_number === '') continue;
    const value = values[name];
    body[name] = typeof value === 'string' ? value.trim() || null : value;
  }
  return body;
}

export function sameDetail(name: DetailName, a: DetailValues, b: DetailValues): boolean {
  if (name === 'sells') return a.sells.toSorted().join() === b.sells.toSorted().join();
  return String(a[name]).trim() === String(b[name]).trim();
}

/** Characters 3 to 12 of a complete GSTIN are the PAN. */
export const panFromGstin = (gstin: string): string | null =>
  /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]{3}$/.test(gstin) ? gstin.slice(2, 12) : null;

export const missingFiles = (
  application: Pick<OwnApplication, 'files' | 'required_files'>,
  types: readonly DocumentType[]
): DocumentType[] =>
  types.filter(
    (type) =>
      application.required_files.includes(type) && !application.files.some((f) => f.type === type)
  );
