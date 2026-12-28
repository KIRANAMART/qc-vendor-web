// Sends one file to our storage: the backend gives a signed link, the file goes there, then the
// backend checks it. All three steps run here on the server, not in the browser:
// - Oracle Object Storage has no CORS setting for a bucket (KAN-324), and none is needed this way;
// - the browser sends one request, so its progress bar is the real upload.
// Used for KYC files (src/lib/registration), photos of product requests (src/lib/catalog) and stock
// files (src/lib/inventory).
import { forwardToBackend, type ForwardOptions } from './forward-to-backend';
import { problem } from './problem';

const STORAGE_TIMEOUT_MS = 60_000;

interface UploadLink {
  id: string;
  method: string;
  url: string;
  headers: Record<string, string>;
}

export interface SignedUpload {
  /** Path of the backend's uploads: POST here, then POST <id>/<finish>. */
  uploads: string[];
  /** The step after the file arrived. */
  finish?: 'complete' | 'check';
  maxBytes: number;
  tooLarge: (bytes: number) => Response;
  /** What the backend wants to know before it gives a link. */
  describe: (sizeBytes: number) => Record<string, unknown>;
  /** Takes the file instead of the storage when the link is one of the mock backend. */
  mockPut: (url: string, file: Uint8Array<ArrayBuffer>) => boolean | null;
}

export async function signedUpload(
  req: Request,
  { uploads, finish = 'complete', maxBytes, tooLarge, describe, mockPut }: SignedUpload,
  options: ForwardOptions = {}
): Promise<Response> {
  const announced = Number(req.headers.get('content-length'));
  if (announced > maxBytes) return tooLarge(announced);
  const file = await readUpTo(req, maxBytes);
  if (file === null) return tooLarge(maxBytes + 1);

  const started = await forwardToBackend(post(req, describe(file.byteLength)), uploads, options);
  if (!started.ok) return started;
  const { data: link } = (await started.json()) as { data: UploadLink };

  const saved = mockPut(link.url, file) ?? (await putFile(link, file, options.fetch ?? fetch));
  if (!saved) {
    return problem(502, 'UPLOAD_FAILED', "We couldn't save the file. Try again in a few minutes.");
  }
  return forwardToBackend(post(req), [...uploads, link.id, finish], options);
}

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
  link: UploadLink,
  file: Uint8Array<ArrayBuffer>,
  send: typeof fetch
): Promise<boolean> {
  try {
    const answer = await send(link.url, {
      method: link.method,
      headers: link.headers,
      body: file,
      redirect: 'error',
      signal: AbortSignal.timeout(STORAGE_TIMEOUT_MS)
    });
    if (!answer.ok) console.error('file upload: storage answered', answer.status);
    return answer.ok;
  } catch (error) {
    // The error name only: the link is signed and must not end up in the logs.
    console.error('file upload failed', error instanceof Error ? error.name : 'unknown');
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
