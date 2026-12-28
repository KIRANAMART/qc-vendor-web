// POST /api/inventory/stock-files?location=<id>&name=stock.csv, body = the CSV (KAN-506).
import type { NextRequest } from 'next/server';
import { crossSite } from '@/lib/auth/route';
import { isSameOrigin } from '@/lib/auth/session';
import { sendStockFile } from '@/lib/inventory/send-stock-file';

export async function POST(req: NextRequest): Promise<Response> {
  if (!isSameOrigin(req)) return crossSite();
  return sendStockFile(req);
}
