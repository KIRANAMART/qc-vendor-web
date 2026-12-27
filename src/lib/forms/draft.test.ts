import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDrafts, readDraft, removeDraft, writeDraft } from './draft';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date('2026-12-21T10:00:00Z') });
});
afterEach(() => vi.useRealTimers());

describe('drafts', () => {
  it('keeps what was typed for some days', () => {
    writeDraft('a', { name: 'Ragi' });
    vi.setSystemTime(new Date('2026-12-28T09:59:00Z'));
    expect(readDraft('a', 7)).toEqual({
      savedAt: '2026-12-21T10:00:00.000Z',
      values: { name: 'Ragi' }
    });
    vi.setSystemTime(new Date('2026-12-28T10:00:00Z'));
    expect(readDraft('a', 7)).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it('starts empty when the stored text is broken', () => {
    localStorage.setItem('qc-vendor-draft:a', '{oops');
    expect(readDraft('a', 7)).toBeNull();
  });

  it('removes one, and all of them on sign out, but nothing else', () => {
    writeDraft('a', 1);
    writeDraft('b', 2);
    writeDraft('c', 3);
    localStorage.setItem('qc-vendor-location', 'loc_1');
    removeDraft('a');
    expect(localStorage).toHaveLength(3);
    clearDrafts();
    expect(Object.keys(localStorage)).toEqual(['qc-vendor-location']);
  });
});
