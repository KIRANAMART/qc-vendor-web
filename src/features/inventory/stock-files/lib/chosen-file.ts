import {
  isCsvName,
  MAX_STOCK_FILE_BYTES,
  NOT_A_CSV,
  readStockFile,
  TOO_LARGE,
  type StockSheet
} from '@/lib/inventory/stock-files';

export interface ChosenFile {
  file: File;
  rows: number;
  /** The location the file is for, when it names one. */
  location: StockSheet['location'];
}

/** Opens the file in the browser, so a wrong one is told before anything is sent. */
export async function openStockFile(file: File): Promise<ChosenFile | { problem: string }> {
  if (!isCsvName(file.name)) return { problem: NOT_A_CSV };
  if (file.size === 0) return { problem: 'This file is empty.' };
  if (file.size > MAX_STOCK_FILE_BYTES) return { problem: TOO_LARGE };
  const sheet = await readStockFile(file);
  if ('problem' in sheet) return sheet;
  return { file, rows: sheet.rows.length, location: sheet.location };
}

export const isOtherPlace = (named: string | null, chosen: string) =>
  named !== null && named.toLowerCase() !== chosen.trim().toLowerCase();
