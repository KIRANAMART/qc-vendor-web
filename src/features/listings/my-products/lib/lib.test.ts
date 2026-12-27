import { describe, expect, it } from 'vitest';
import { bulkText, copiedText } from './results';
import { statusNote } from './status';

const row = (changes: Partial<Parameters<typeof statusNote>[0]>) =>
  statusNote({
    status: 'live',
    paused: null,
    stopped_because: null,
    price_paise: 100,
    stock: 5,
    out_of_stock: false,
    ...changes
  });

describe('statusNote', () => {
  const paused = { at: '2026-12-21T05:00:00Z', by_name: 'Sunita Sharma', by_you: false };

  it('says what to do or who did it', () => {
    expect(row({})).toBeNull();
    expect(row({ out_of_stock: true, stock: 0 })).toBe('Out of stock');
    expect(row({ status: 'paused', paused })).toBe('By Sunita, 21 Dec');
    expect(row({ status: 'paused', paused: { ...paused, by_you: true } })).toBe('By you, 21 Dec');
    expect(row({ status: 'paused', paused: { ...paused, by_name: null } })).toBe('On 21 Dec');
  });

  it('names what is missing; stock 0 is a count', () => {
    expect(row({ status: 'to_finish', price_paise: null, stock: null })).toBe(
      'Needs price and stock'
    );
    expect(row({ status: 'to_finish', price_paise: null, stock: 0 })).toBe('Needs price');
    expect(row({ status: 'to_finish', stock: null, paused })).toBe('Needs stock, and is paused');
  });

  it('says why we stopped it', () => {
    expect(row({ status: 'stopped', stopped_because: 'drug_licence' })).toBe(
      'Your drug licence has ended'
    );
    expect(row({ status: 'stopped', stopped_because: 'product' })).toBe(
      'Not sold on KiranaMart now'
    );
  });
});

describe('results', () => {
  const failed = (message: string) => ({ listing_id: message, message });

  it('counts, and gives the reason when there is only one', () => {
    expect(bulkText({ done: ['a', 'b'], failed: [] }, 'paused')).toBe('2 paused');
    expect(bulkText({ done: ['a'], failed: [failed('It is stopped.')] }, 'put on sale')).toBe(
      '1 put on sale, 1 could not be put on sale. It is stopped.'
    );
    expect(bulkText({ done: [], failed: [failed('A'), failed('B')] }, 'removed')).toBe(
      '0 removed, 2 could not be removed. Open them one by one to see why.'
    );
    expect(copiedText(0, 1)).toMatch('sold there already');
    expect(copiedText(2, 1)).toBe('2 products added at 1 other location');
  });
});
