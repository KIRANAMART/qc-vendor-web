// POST /api/registration/logout ("Exit"): ends the applicant's session and clears the cookie (KAN-320).
import { NextResponse, type NextRequest } from 'next/server';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { crossSite } from '@/lib/auth/route';
import { isSameOriginJson } from '@/lib/auth/session';
import { clearApplicationCookie } from '@/lib/registration/session';

export async function POST(req: NextRequest): Promise<Response> {
  if (!isSameOriginJson(req)) return crossSite();
  const answer = await forwardToBackend(
    req,
    ['vendor', 'v1', 'partners', 'registration', 'logout'],
    { registrationSession: true }
  );
  // The cookie goes anyway; without it the session ends after 8 hours.
  if (!answer.ok && answer.status !== 401) {
    console.error('registration logout: backend answered', answer.status);
  }
  const res = new NextResponse(null, { status: 204 });
  clearApplicationCookie(res);
  return res;
}
