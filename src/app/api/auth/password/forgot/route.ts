// POST /api/auth/password/forgot { identifier } -> 202 always (no account leak), 429 after 3 per hour.
import { NextResponse } from 'next/server';
import { forgotPasswordSchema } from '@/features/auth/schemas/forgot-password';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';

export const POST = jsonAuthRoute(forgotPasswordSchema, async ({ identifier }) => {
  await getAuthAdapter().forgotPassword(identifier);
  return new NextResponse(null, { status: 202 });
});
