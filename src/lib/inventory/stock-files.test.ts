import { describe, expect, it } from 'vitest';
import { readStockFile, readStockSheet } from './stock-files';

describe('readStockSheet', () => {
  it('reads the columns by name, with commas or the semicolons of Excel', () => {
    const sheet = {
      rows: [{ line: 2, cells: { sku: 'PR-1', stock: '24' } }],
      location: 'JP Nagar'
    };
    expect(readStockSheet('\uFEFFSKU,Stock,Location\r\nPR-1,24,JP Nagar\r\n')).toMatchObject(sheet);
    expect(readStockSheet('Location;Stock;SKU\nJP Nagar;24;PR-1\n;;\n')).toMatchObject(sheet);
  });

  it('takes barcodes when there is no SKU column', () => {
    expect(readStockSheet('barcode,stock\n8901000000040,5')).toMatchObject({
      rows: [{ cells: { sku: '8901000000040' } }],
      location: null
    });
  });

  it.each([
    ['', 'This file is empty.'],
    ['sku,stock\n', 'This file has no products.'],
    ['sku,name\nPR-1,x', 'The column stock is missing.'],
    ['name\nx', 'The columns sku and stock are missing.'],
    ['sku,stock,stock\nPR-1,1,2', 'The column stock is in the file twice.'],
    [`sku,stock\n${'PR-1,1\n'.repeat(5001)}`, 'This file has 5,001 rows, the limit is 5,000.']
  ])('refuses %#', (text, problem) => {
    expect(readStockSheet(text)).toEqual({ problem: expect.stringContaining(problem) });
  });

  it('does not guess the letters of a file that is not UTF-8', async () => {
    const latin = new Blob([new Uint8Array([0x73, 0x6b, 0x75, 0x2c, 0xe9])]);
    expect(await readStockFile(latin)).toEqual({ problem: expect.stringContaining('UTF-8') });
  });
});
