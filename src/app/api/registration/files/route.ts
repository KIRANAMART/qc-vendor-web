// POST /api/registration/files?type=pan_card&name=pan.jpg, body = the file (KAN-320).
import type { NextRequest } from 'next/server';
import { crossSite } from '@/lib/auth/route';
import { isSameOrigin } from '@/lib/auth/session';
import { sendDocument } from '@/lib/registration/send-document';

export async function POST(req: NextRequest): Promise<Response> {
  if (!isSameOrigin(req)) return crossSite();
  return sendDocument(req);
}
