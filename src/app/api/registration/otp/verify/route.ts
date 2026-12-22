// POST /api/registration/otp/verify { phone, code } -> starts or opens the application (KAN-320).
// The token goes into an httpOnly cookie; the browser gets only the application.
import type { components } from '@kiranamart/api-vendor';
import { NextResponse, type NextRequest } from 'next/server';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { crossSite } from '@/lib/auth/route';
import { isSameOriginJson } from '@/lib/auth/session';
import { setApplicationCookie } from '@/lib/registration/session';

type Opened = { data: components['schemas']['OpenedApplicationResource'] };

export async function POST(req: NextRequest): Promise<Response> {
  if (!isSameOriginJson(req)) return crossSite();
  const answer = await forwardToBackend(
    req,
    ['vendor', 'v1', 'partners', 'registration', 'otp', 'verify'],
    { registrationSession: true }
  );
  if (!answer.ok) return answer;
  const { data } = (await answer.json()) as Opened;
  const res = NextResponse.json(
    { data: { is_new: data.is_new, application: data.application } },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  setApplicationCookie(res, data.access_token, data.expires_at);
  return res;
}
