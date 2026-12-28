// What a stock file may be (INV-W3.2, same limits as qc-backend KAN-502). Checked in the browser
// before sending, in our route handler, and again by the backend.
import { columnName, readCsv } from '@/lib/csv';

export const MAX_STOCK_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_STOCK_FILE_ROWS = 5000;
export const STOCK_FILE_TYPE = 'text/csv';

export const NOT_A_CSV =
  'Pick a CSV file. In Excel use "Save as" and then "CSV UTF-8 (Comma delimited)".';
export const TOO_LARGE = 'The file is larger than 10 MB.';
const NOT_READABLE =
  'This file can\'t be read. In Excel pick "Save as" and then "CSV UTF-8 (Comma delimited)".';

const NEEDED = ['sku', 'stock'];
const READ = [...NEEDED, 'stock_now', 'sold_out', 'low_at', 'location'];

export interface StockSheetRow {
  line: number;
  /** By column name; '' when the column or the cell is missing. */
  cells: Record<string, string>;
}

export interface StockSheet {
  rows: StockSheetRow[];
  /** The location the rows name, when they all name the same one. */
  location: string | null;
}

export const isCsvName = (name: string) => /\.csv$/i.test(name);

/** Throws for the old "CSV" of Excel, where "é" and "₹" are lost. */
export async function readStockFile(file: Blob): Promise<StockSheet | { problem: string }> {
  try {
    const bytes = await file.arrayBuffer();
    return readStockSheet(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return { problem: NOT_READABLE };
  }
}

export function readStockSheet(text: string): StockSheet | { problem: string } {
  const [header, ...lines] = readCsv(text.replace(/^\uFEFF/, ''));
  if (!header) return { problem: 'This file is empty.' };
  let columns = header.cells.map(columnName);
  // Who starts without our download may only have barcodes.
  if (!columns.includes('sku')) {
    columns = columns.map((column) => (column === 'barcode' ? 'sku' : column));
  }
  const missing = NEEDED.filter((column) => !columns.includes(column));
  if (missing.length > 0) {
    return {
      problem: `${missing.length === 1 ? `The column ${missing[0]} is` : `The columns ${missing.join(' and ')} are`} missing. Download your list and change that file.`
    };
  }
  const twice = READ.find((column) => columns.filter((one) => one === column).length > 1);
  if (twice) return { problem: `The column ${twice} is in the file twice.` };
  const rows = lines
    .map(({ line, cells }) => ({
      line,
      cells: Object.fromEntries(READ.map((name) => [name, cells[columns.indexOf(name)] ?? '']))
    }))
    .filter(({ cells }) => READ.some((name) => cells[name] !== ''));
  if (rows.length === 0) {
    return { problem: 'This file has no products. Download your list and change that file.' };
  }
  if (rows.length > MAX_STOCK_FILE_ROWS) {
    const count = rows.length.toLocaleString('en-IN');
    return {
      problem: `This file has ${count} rows, the limit is 5,000. Split it into smaller files.`
    };
  }
  const named = new Set(rows.map(({ cells }) => cells.location).filter(Boolean));
  return { rows, location: named.size === 1 ? [...named][0]! : null };
}
