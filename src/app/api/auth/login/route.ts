// POST /api/auth/login  { identifier, password, remember } -> signs in, sets httpOnly cookies.
// The answer has only the user and where to go next; the tokens stay in cookies.
import { NextResponse } from 'next/server';
import { loginSchema } from '@/features/auth/schemas/login';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { landingPath } from '@/lib/auth/permissions';
import { jsonAuthRoute } from '@/lib/auth/route';
import { setSessionCookies } from '@/lib/auth/session';

export const POST = jsonAuthRoute(loginSchema, async ({ identifier, password, remember }) => {
  const result = await getAuthAdapter().login(identifier, password, remember);
  const res = NextResponse.json({ user: result.user, home: landingPath(result.user) });
  setSessionCookies(res, result.tokens, remember);
  return res;
});
