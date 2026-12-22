/** A problem+json response (RFC 9457) like the backend's, for our own proxy and the mock backend. */
export function problem(
  status: number,
  code: string,
  detail: string,
  extra: {
    requestId?: string | null;
    errors?: { field: string; message: string }[];
    /** Seconds, sent as Retry-After. */
    retryAfter?: number;
    /** Extra members of this code. */
    extensions?: Record<string, unknown>;
  } = {}
): Response {
  return Response.json(
    {
      status,
      code,
      detail,
      ...(extra.requestId ? { request_id: extra.requestId } : {}),
      ...(extra.errors ? { errors: extra.errors } : {}),
      ...extra.extensions
    },
    {
      status,
      headers: {
        'Content-Type': 'application/problem+json',
        'Cache-Control': 'no-store',
        ...(extra.retryAfter ? { 'Retry-After': String(extra.retryAfter) } : {})
      }
    }
  );
}
