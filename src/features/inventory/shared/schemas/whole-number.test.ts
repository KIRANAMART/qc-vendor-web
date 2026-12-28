import { describe, expect, it } from 'vitest';
import { countSchema, goodsSchema, readLevel, readNumber } from './whole-number';

describe('numbers of pieces', () => {
  it.each([
    ['0', 0],
    [' 24 ', 24],
    ['1,800', 1800],
    ['99999', 99_999]
  ])('reads %s', (text, value) => {
    expect(readNumber(countSchema, text)).toEqual({ value });
  });

  it.each([
    ['12.5', 'Whole pieces only'],
    ['12,5', 'Whole pieces only'],
    ['-3', 'Enter a whole number from 0 to 99,999'],
    ['100000', 'Enter a whole number from 0 to 99,999'],
    ['two', 'Enter a whole number from 0 to 99,999']
  ])('refuses %s', (text, problem) => {
    expect(readNumber(countSchema, text)).toEqual({ problem });
  });

  it('needs at least one new piece', () => {
    expect(readNumber(goodsSchema, '0').problem).toBe('Enter a whole number from 1 to 99,999');
  });

  it('takes the level away when it is empty', () => {
    expect(readLevel('  ')).toEqual({ value: null });
    expect(readLevel('10')).toEqual({ value: 10 });
    expect(readLevel('10000')).toEqual({ problem: 'Enter a whole number from 0 to 9,999' });
  });
});
