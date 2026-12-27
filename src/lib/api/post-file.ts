import { ApiError, type ProblemDetails } from './api-error';

export interface PostFileInput {
  /** One of our own routes, e.g. /api/catalog/photos?name=front.jpg. */
  url: string;
  file: File;
  contentType: string;
  signal: AbortSignal;
  /** Bytes sent so far. */
  onProgress: (sent: number) => void;
}

/** XMLHttpRequest, because fetch can't report upload progress. */
export function postFile<Data>(input: PostFileInput): Promise<Data> {
  const { url, file, contentType, signal, onProgress } = input;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.upload.addEventListener('progress', (e) => onProgress(e.loaded));
    xhr.addEventListener('load', () => {
      const body = parse(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((body as { data: Data }).data);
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
