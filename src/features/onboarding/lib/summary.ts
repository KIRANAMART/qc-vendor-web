import { DOCUMENTS } from '../config/documents';
import { BUSINESS_TYPES, DELIVERY_MODES, PRODUCT_GROUPS } from '@/config/business-labels';
import type { DocumentType, OwnApplication, SaveStep } from '../types';
import { formatDay, formatPhone } from '@/lib/format';

type Rows = [label: string, value: string][];

/** "4 of 4: GST certificate, PAN card" or "3 of 4. FSSAI licence is missing" */
export function filesText(application: OwnApplication, types: readonly DocumentType[]): string {
  const there = types.filter((type) => application.files.some((file) => file.type === type));
  const gone = types.filter((type) => !there.includes(type)).map((type) => DOCUMENTS[type].title);
  const count = `${there.length} of ${types.length}`;
  if (gone.length === 0) return `${count}: ${there.map((t) => DOCUMENTS[t].title).join(', ')}`;
  return `${count}. ${gone.join(', ')} ${gone.length === 1 ? 'is' : 'are'} missing`;
}

const licence = (number: string | null, until: string | null) =>
  [number, until && `until ${formatDay(until)}`].filter(Boolean).join(', ');

/** The saved application as rows per step: the review step and the status page. */
export function summaryRows(application: OwnApplication): Record<SaveStep, Rows> {
  const { business, owner, documents, bank, required_files: required } = application;
  const place = [business.city_name, business.pincode].filter(Boolean).join(' ');
  return {
    business: [
      ['Shop name', business.shop_name ?? ''],
      ['Legal name', business.legal_name ?? ''],
      ['Type', business.business_type ? BUSINESS_TYPES[business.business_type] : ''],
      ['Address', [business.building_street, business.area, place].filter(Boolean).join(', ')],
      ['Sells', business.sells.map((group) => PRODUCT_GROUPS[group]).join(', ')],
      ['Delivery', business.delivery_mode ? DELIVERY_MODES[business.delivery_mode] : '']
    ],
    owner: [
      ['Name', owner.owner_name ?? ''],
      ['Mobile', formatPhone(owner.owner_phone)],
      ['Email', owner.owner_email ?? '']
    ],
    documents: [
      ['GSTIN', documents.gstin ?? ''],
      ['PAN', documents.pan ?? ''],
      ...(required.includes('fssai_licence')
        ? ([['FSSAI', licence(documents.fssai_number, documents.fssai_valid_until)]] as Rows)
        : []),
      ...(required.includes('drug_licence')
        ? ([
            [
              'Drug licence',
              licence(documents.drug_licence_number, documents.drug_licence_valid_until)
            ]
          ] as Rows)
        : []),
      [
        'Files',
        filesText(
          application,
          required.filter((type) => type !== 'bank_proof')
        )
      ]
    ],
    bank: [
      ['Name', bank.bank_account_name ?? ''],
      ['Account', bank.bank_account_number ?? ''],
      ['IFSC', bank.bank_ifsc ?? ''],
      ['Files', filesText(application, ['bank_proof'])]
    ]
  };
}
