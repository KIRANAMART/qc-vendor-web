import { expect, it } from 'vitest';
import { readCsv, writeCsv } from './csv';

it('keeps separators, quotes and line breaks inside quotes', () => {
  const rows = [
    ['sku', 'product'],
    ['PR-1', 'Rice, "old"\n1 kg'],
    ['PR-2', null]
  ];
  const text = writeCsv(rows);
  expect(text.startsWith('\uFEFFsku,product\r\n')).toBe(true);
  expect(readCsv(text.slice(1)).map(({ cells }) => cells)).toEqual([
    ['sku', 'product'],
    ['PR-1', 'Rice, "old"\n1 kg'],
    ['PR-2', '']
  ]);
});

it('counts empty lines, so the number is the one Excel shows', () => {
  expect(readCsv('sku\n\nPR-1').map(({ line }) => line)).toEqual([1, 3]);
});
