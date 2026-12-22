import { ApiError, type ProblemDetails } from '@/lib/api/api-error';
import { fileTypeOf } from '../lib/files';
import type { ApplicationFile, DocumentType } from '../types';

export interface SendFileInput {
  type: DocumentType;
  file: File;
  signal: AbortSignal;
  /** Bytes sent so far. */
  onProgress: (sent: number) => void;
}

/** XMLHttpRequest, because fetch can't report upload progress. */
export function sendFile({
  type,
  file,
  signal,
  onProgress
}: SendFileInput): Promise<ApplicationFile> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const query = new URLSearchParams({ type, name: file.name.slice(-191) });
    xhr.open('POST', `/api/registration/files?${query}`);
    xhr.setRequestHeader('Content-Type', fileTypeOf(file) ?? 'application/octet-stream');
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.upload.addEventListener('progress', (e) => onProgress(e.loaded));
    xhr.addEventListener('load', () => {
      const body = parse(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((body as { data: ApplicationFile }).data);
      } else {
        reject(
          new ApiError(
            xhr.status,
            body && typeof body === 'object' ? (body as ProblemDetails) : {},
            xhr.getResponseHeader('x-request-id') ?? undefined,
            Number(xhr.getResponseHeader('retry-after')) || undefined
          )
        );
      }
    });
    xhr.addEventListener('error', () => reject(new ApiError(0)));
    xhr.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
    signal.addEventListener('abort', () => xhr.abort());
    xhr.send(file);
  });
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
