// POST /api/catalog/photos?name=front.jpg, body = the photo of a product request (KAN-377).
import type { NextRequest } from 'next/server';
import { crossSite } from '@/lib/auth/route';
import { isSameOrigin } from '@/lib/auth/session';
import { sendPhoto } from '@/lib/catalog/send-photo';

export async function POST(req: NextRequest): Promise<Response> {
  if (!isSameOrigin(req)) return crossSite();
  return sendPhoto(req);
}
