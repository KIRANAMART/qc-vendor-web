import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import type { OwnApplication } from '../types';
import { testApplication, testFile } from '../test-application';
import { isNewFile, isReady, openChanges } from './changes';
import { missingFiles, panFromGstin, toDetailsBody, toDetailValues } from './details';
import { failureText } from '@/lib/api/failure-text';
import { isOutdated, missingOf } from './errors';
import { checkFile, fileTypeOf } from './files';
import { formatDateTime, formatDay, formatPhone } from '@/lib/format';
import { resumePath, safeRegistrationNext } from './paths';
import { canOpenStep, savedText, stepStateOf } from './progress';
import { statusLabel } from './status';
import { filesText } from './summary';

const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type });

const asked = (item: string, fixed = false) =>
  ({
    item,
    reason: 'other',
    message: null,
    fixed
  }) as OwnApplication['requested_changes'][number];

describe('resume', () => {
  it('goes on at the first incomplete step, else at the status page', () => {
    expect(resumePath({ next_step: 'documents' })).toBe('/register/documents');
    expect(resumePath({ next_step: null })).toBe('/application');
  });

  it('opens finished steps again, never later ones', () => {
    const draft = { next_step: 'documents' } as const;
    expect(canOpenStep(draft, 'business')).toBe(true);
    expect(canOpenStep(draft, 'documents')).toBe(true);
    expect(canOpenStep(draft, 'bank')).toBe(false);
    expect(stepStateOf(draft, 'business', 'documents')).toBe('complete');
    expect(stepStateOf(draft, 'documents', 'business')).toBe('pending');
  });

  it('returns only to our own registration pages', () => {
    expect(safeRegistrationNext('/register/bank')).toBe('/register/bank');
    for (const bad of ['/register', '/orders', 'https://evil.test/register/bank', undefined]) {
      expect(safeRegistrationNext(bad)).toBeNull();
    }
  });
});

describe('details', () => {
  it('clears an empty box but leaves out an empty account number', () => {
    const values = { ...toDetailValues(testApplication()), bank_ifsc: ' ' };
    const names = ['bank_ifsc', 'bank_account_number', 'bank_account_number_confirmation'] as const;
    expect(toDetailsBody(names, values)).toEqual({ bank_ifsc: null });
  });

  it('never puts the masked account number in the form', () => {
    expect(toDetailValues(testApplication()).bank_account_number).toBe('');
  });

  it('reads the PAN from a complete GSTIN only', () => {
    expect(panFromGstin('29ABCDE1234F1Z5')).toBe('ABCDE1234F');
    expect(panFromGstin('29ABCDE1234F1Z')).toBeNull();
  });

  it('lists only files that are required and not there', () => {
    const application = testApplication({ files: [testFile('pan_card')] });
    expect(missingFiles(application, ['pan_card', 'fssai_licence', 'drug_licence'])).toEqual([
      'fssai_licence'
    ]);
    expect(filesText(application, ['pan_card', 'fssai_licence'])).toBe(
      '1 of 2. FSSAI licence is missing'
    );
  });
});

describe('files', () => {
  it('accepts PDF, JPG and PNG up to 5 MB, also without a type from the browser', () => {
    expect(checkFile(file('a.pdf', 'application/pdf', 5 * 1024 * 1024))).toBeNull();
    expect(fileTypeOf(file('photo.JPG', ''))).toBe('image/jpeg');
  });

  it('says what is wrong with the others', () => {
    expect(checkFile(file('a.docx', 'application/msword'))?.message).toContain('Word files');
    expect(checkFile(file('a.heic', 'image/heic'))?.note).toBe('HEIC file');
    expect(checkFile(file('a.pdf', 'application/pdf', 0))?.message).toContain('empty');
    expect(checkFile(file('a.pdf', 'application/pdf', 5 * 1024 * 1024 + 1))?.message).toContain(
      'The limit is 5 MB'
    );
  });
});

describe('changes requested', () => {
  const application = testApplication({
    status: 'changes_requested',
    submit_count: 1,
    open_items: ['sells', 'fssai_licence'],
    requested_changes: [asked('sells'), asked('fssai_licence')],
    history: [
      {
        status: 'changes_requested',
        submit_count: 1,
        changes_count: 2,
        happened_at: '2026-12-21T10:35:00Z'
      }
    ]
  });
  const saved = toDetailValues(application);
  const [sells, fssai] = openChanges(application);

  it('is ready after a new file or a changed detail', () => {
    expect(isReady(application, sells, saved, saved)).toBe(false);
    expect(isReady(application, sells, saved, { ...saved, sells: ['dairy'] })).toBe(true);
    expect(isReady(application, fssai, saved, saved)).toBe(false);
    const file = testFile('fssai_licence', { uploaded_at: '2026-12-22T03:00:00Z' });
    expect(isNewFile(application, file)).toBe(true);
    expect(isReady({ ...application, files: [file] }, fssai, saved, saved)).toBe(true);
  });

  it('asks for a file that became necessary and drops one that is not needed any more', () => {
    const medicines = {
      ...application,
      required_files: ['drug_licence'] as OwnApplication['required_files'],
      open_items: ['sells', 'fssai_licence', 'drug_licence'] as OwnApplication['open_items'],
      files: []
    };
    const changes = openChanges(medicines);
    expect(changes.map((change) => change.item)).toEqual(['sells', 'drug_licence']);
    expect(isReady(medicines, changes[1], saved, saved)).toBe(false);
  });
});

describe('texts', () => {
  it('shows India time', () => {
    expect(formatDateTime('2026-12-20T05:50:00Z')).toBe('20 Dec 2026, 11:20');
    expect(formatDay('2028-06-30')).toBe('30 Jun 2028');
    expect(formatPhone('+919800000101')).toBe('+91 98000 00101');
  });

  it('tells when the draft was saved', () => {
    expect(savedText(testApplication())).toBe('Draft saved 20 Dec 2026, 10:42');
    const now = new Date().toISOString();
    expect(savedText(testApplication({ saved_at: now }))).toMatch(/^Draft saved \d\d:\d\d$/);
    const { business } = testApplication();
    const empty = Object.fromEntries(Object.keys(business).map((key) => [key, null]));
    const fresh = { ...empty, sells: [] } as unknown as OwnApplication['business'];
    expect(savedText(testApplication({ business: fresh, files: [] }))).toBe('Not saved yet');
  });

  it('calls the second submit "Sent again"', () => {
    expect(statusLabel({ status: 'submitted', submit_count: 1 })).toBe('Submitted');
    expect(statusLabel({ status: 'submitted', submit_count: 2 })).toBe('Sent again');
  });

  it('reads the server answers', () => {
    const missing = [{ step: 'documents', item: 'pan_card', field: 'pan_card', message: 'Add it' }];
    expect(missingOf(new ApiError(409, { missing }))).toEqual(missing);
    expect(missingOf(new Error('x'))).toEqual([]);
    expect(isOutdated(new ApiError(409, { code: 'VENDOR_APPLICATION_ALREADY_SUBMITTED' }))).toBe(
      true
    );
    expect(failureText('save', new ApiError(503, { request_id: 'r-1' }))).toBe(
      "Couldn't save. Check your internet and try again. Request id r-1."
    );
  });
});
