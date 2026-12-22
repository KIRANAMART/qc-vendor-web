import type { ChangeItem, DocumentType } from '../types';

/** Texts of each KYC file (VND-W3). `inText` is used inside a sentence: "Add your PAN card". */
export const DOCUMENTS: Record<DocumentType, { title: string; inText: string; hint: string }> = {
  gst_certificate: {
    title: 'GST certificate',
    inText: 'GST certificate',
    hint: 'All pages in one file.'
  },
  pan_card: {
    title: 'PAN card',
    inText: 'PAN card',
    hint: "The business PAN, or the owner's for a proprietorship."
  },
  fssai_licence: {
    title: 'FSSAI licence',
    inText: 'FSSAI licence',
    hint: "Must show this shop's name and address."
  },
  address_proof: {
    title: 'Address proof',
    inText: 'address proof',
    hint: "Electricity bill or rent agreement with the shop address. Please don't send Aadhaar."
  },
  drug_licence: {
    title: 'Drug licence',
    inText: 'drug licence',
    hint: 'Needed because you sell basic medicines.'
  },
  bank_proof: {
    title: 'Bank proof',
    inText: 'bank proof',
    hint: 'Cancelled cheque or first page of the passbook. Name, account number and IFSC must be readable.'
  }
};

/** The files of step 3, in the order of the page. Bank proof is asked in the Bank step. */
export const DOCUMENT_STEP_FILES: DocumentType[] = [
  'gst_certificate',
  'pan_card',
  'fssai_licence',
  'address_proof',
  'drug_licence'
];

export const isDocumentType = (value: string): value is DocumentType => value in DOCUMENTS;

/** The file that belongs to an item, or null for a typed detail. */
export const documentOf = (item: ChangeItem): DocumentType | null =>
  isDocumentType(item) ? item : null;
