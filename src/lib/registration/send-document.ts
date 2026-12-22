// Sends one KYC file to the private bucket (KAN-320). The backend gives a signed link, the file goes
// there, then the backend checks it. All three steps run here on the server, not in the browser:
// - Oracle Object Storage has no CORS setting for a bucket (KAN-324), and none is needed this way;
// - the browser sends one request, so its progress bar is the real upload.
import type { components } from '@kiranamart/api-vendor';
import { forwardToBackend, type ForwardOptions } from '@/lib/api/forward-to-backend';
import { isMockUrl, mockPutFile } from '@/lib/api/mock-registration';
import { problem } from '@/lib/api/problem';
import { MAX_FILE_BYTES, isFileType, tooLargeText } from './files';

type UploadLink = { data: components['schemas']['UploadLinkResource'] };

const UPLOADS = ['vendor', 'v1', 'partners', 'application', 'uploads'];
const STORAGE_TIMEOUT_MS = 60_000;

export async function sendDocument(req: Request, options: ForwardOptions = {}): Promise<Response> {
  const query = new URL(req.url).searchParams;
  const contentType = req.headers.get('content-type') ?? '';
  if (!isFileType(contentType)) {
    return problem(400, 'DOCUMENT_TYPE_NOT_ALLOWED', 'Send a PDF, JPG or PNG.');
  }
  const announced = Number(req.headers.get('content-length'));
  if (announced > MAX_FILE_BYTES) return tooLarge(announced);
  const file = await readUpTo(req, MAX_FILE_BYTES);
  if (file === null) return tooLarge(MAX_FILE_BYTES + 1);

  const started = await forwardToBackend(
    post(req, {
      type: query.get('type'),
      file_name: query.get('name'),
      content_type: contentType,
      size_bytes: file.byteLength
    }),
    UPLOADS,
    options
  );
  if (!started.ok) return started;
  const { data: link } = (await started.json()) as UploadLink;

  if (!(await putFile(link, file, options.fetch ?? fetch))) {
    return problem(502, 'UPLOAD_FAILED', "We couldn't save the file. Try again in a few minutes.");
  }
  return forwardToBackend(post(req), [...UPLOADS, link.id, 'complete'], options);
}

const tooLarge = (bytes: number) => problem(400, 'DOCUMENT_TOO_LARGE', tooLargeText(bytes));

/** The same caller (cookie, browser IP, request id), as a JSON call to the backend. */
function post(req: Request, body?: unknown): Request {
  const headers = new Headers(req.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  return new Request(new URL('/', req.url), {
    method: 'POST',
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
}

async function putFile(
  link: UploadLink['data'],
  file: Uint8Array<ArrayBuffer>,
  send: typeof fetch
): Promise<boolean> {
  if (isMockUrl(link.url)) return mockPutFile(link.url, file);
  try {
    const answer = await send(link.url, {
      method: link.method,
      headers: link.headers,
      body: file,
      redirect: 'error',
      signal: AbortSignal.timeout(STORAGE_TIMEOUT_MS)
    });
    if (!answer.ok) console.error('document upload: storage answered', answer.status);
    return answer.ok;
  } catch (error) {
    // The error name only: the link is signed and must not end up in the logs.
    console.error('document upload failed', error instanceof Error ? error.name : 'unknown');
    return false;
  }
}

/** Null when more than `limit` bytes arrive, whatever Content-Length said. */
async function readUpTo(req: Request, limit: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const file = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    file.set(chunk, at);
    at += chunk.byteLength;
  }
  return file;
}
