// POST /api/auth/password/reset { token, password } -> 204. Forgot-password and invite links both
// end here. The backend signs out every other session of that user.
import { NextResponse } from 'next/server';
import { resetPasswordSchema } from '@/features/auth/schemas/reset-password';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';

export const POST = jsonAuthRoute(resetPasswordSchema, async ({ token, password }) => {
  await getAuthAdapter().resetPassword(token, password);
  return new NextResponse(null, { status: 204 });
});
