// Browser -> backend proxy for the typed client (src/lib/api/browser-client.ts, KAN-169).
// forwardToBackend adds the access token from the httpOnly cookie (401 without one).
import { forwardToBackend } from '@/lib/api/forward-to-backend';

type Context = { params: Promise<{ path: string[] }> };

export const dynamic = 'force-dynamic';

async function handle(req: Request, { params }: Context): Promise<Response> {
  const { path } = await params;
  return forwardToBackend(req, path);
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
