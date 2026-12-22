// "View" (KAN-320): asks the backend for a 5-minute link to an own file and sends the new tab there.
import type { components } from '@kiranamart/api-vendor';
import { forwardToBackend, type ForwardOptions } from '@/lib/api/forward-to-backend';
import { isMockUrl, mockFileResponse } from '@/lib/api/mock-registration';
import { REGISTER_PATH } from './pages';

type ViewLink = { data: components['schemas']['ViewLinkResource'] };

export async function openDocument(
  req: Request,
  id: string,
  options: ForwardOptions = {}
): Promise<Response> {
  const headers = new Headers(req.headers);
  const answer = await forwardToBackend(
    new Request(new URL('/', req.url), { method: 'POST', headers }),
    ['vendor', 'v1', 'partners', 'application', 'documents', id, 'link'],
    options
  );
  if (answer.status === 401) return goTo(`${REGISTER_PATH}?reason=ended`);
  if (!answer.ok) {
    const missing = answer.status === 404;
    return new Response(
      missing
        ? 'This file is not here any more. Close this tab and reload the page.'
        : "Couldn't open the file. Close this tab and try again.",
      { status: missing ? 404 : 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
  const { data } = (await answer.json()) as ViewLink;
  return isMockUrl(data.url) ? mockFileResponse(data.url) : goTo(data.url);
}

const goTo = (location: string) =>
  new Response(null, {
    status: 303,
    headers: { Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }
  });
