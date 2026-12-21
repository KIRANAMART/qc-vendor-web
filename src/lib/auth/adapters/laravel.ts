// Laravel vendor auth (KAN-169): qc-backend /vendor/v1/auth (KAN-163) through the typed client.
// Maps the backend's snake_case resources to our types and problem+json errors to AuthError.
import type { components } from '@kiranamart/api-vendor';
import { createBackendClient } from '@/lib/api/backend';
import { AuthError, isAuthErrorCode } from '../errors';
import { currentForwardedHeaders } from '../forwarded-headers';
import type { SignInResult, VendorAuthAdapter, VendorUser } from '../types';

type Schemas = components['schemas'];
type FetchFn = (request: Request) => Promise<Response>;

interface ProblemBody {
  code?: unknown;
  detail?: unknown;
  message?: unknown;
  request_id?: unknown;
  errors?: unknown;
}

const unix = (value: string) => Math.floor(new Date(value).getTime() / 1000);

export function toUser(p: Schemas['VendorProfileResource']): VendorUser {
  return {
    id: p.id,
    name: p.name,
    phone: p.phone,
    email: p.email,
    role: p.role,
    permissions: p.permissions,
    vendorId: p.vendor.id
  };
}

function toSignIn(t: Schemas['VendorTokensResource']): SignInResult {
  return {
    user: toUser(t.user),
    tokens: {
      accessToken: t.access_token,
      accessExpiresAt: unix(t.access_token_expires_at),
      refreshToken: t.refresh_token,
      refreshExpiresAt: unix(t.refresh_token_expires_at)
    }
  };
}

/** problem+json (or Laravel's validation JSON) -> AuthError with the same code. */
export function toAuthError(body: unknown, response: Response): AuthError {
  const problem = (body && typeof body === 'object' ? body : {}) as ProblemBody;
  const retry = Number(response.headers.get('retry-after'));
  const retryAfter = Number.isFinite(retry) && retry > 0 ? retry : undefined;
  const requestId =
    typeof problem.request_id === 'string'
      ? problem.request_id
      : (response.headers.get('x-request-id') ?? undefined);
  const message =
    typeof problem.detail === 'string'
      ? problem.detail
      : typeof problem.message === 'string'
        ? problem.message
        : undefined;

  const fields: Record<string, string> = {};
  if (Array.isArray(problem.errors)) {
    for (const e of problem.errors as { field?: unknown; message?: unknown }[]) {
      if (typeof e.field === 'string' && typeof e.message === 'string')
        fields[e.field] ??= e.message;
    }
  }

  let code = isAuthErrorCode(problem.code) ? problem.code : undefined;
  if (!code) {
    if (response.status === 401) code = 'UNAUTHENTICATED';
    else if (response.status === 429) code = 'RATE_LIMITED';
    else if (response.status === 400 || response.status === 422) code = 'VALIDATION_FAILED';
    else code = 'SERVER_ERROR';
  }
  return new AuthError(code, { message, retryAfter, requestId, fields });
}

type Result<T> = { data?: T; error?: unknown; response: Response };

async function call<T>(run: () => Promise<Result<T>>): Promise<T | undefined> {
  let result: Result<T>;
  try {
    result = await run();
  } catch {
    throw new AuthError('SERVER_ERROR', { message: 'The server could not be reached.' });
  }
  if (!result.response.ok) throw toAuthError(result.error, result.response);
  return result.data;
}

function required<T>(data: T | undefined): T {
  if (data === undefined)
    throw new AuthError('SERVER_ERROR', { message: 'Empty answer from the server.' });
  return data;
}

const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

interface LaravelAdapterOptions {
  fetch?: FetchFn;
  /** Browser IP, device + request id to pass to the backend (KAN-175); default: the current request. */
  forwardedHeaders?: () => Promise<Record<string, string>>;
}

export function createLaravelAuthAdapter(options: LaravelAdapterOptions = {}): VendorAuthAdapter {
  const forwarded = options.forwardedHeaders ?? currentForwardedHeaders;
  const backendFetch: FetchFn = async (request) => {
    for (const [name, value] of Object.entries(await forwarded())) {
      if (!request.headers.has(name)) request.headers.set(name, value);
    }
    return (options.fetch ?? fetch)(request);
  };
  const api = () => createBackendClient({ fetch: backendFetch });

  return {
    async login(identifier, password, remember) {
      const data = await call(() =>
        api().POST('/auth/login', { body: { identifier, password, remember } })
      );
      return toSignIn(required(data).data);
    },

    async refresh(refreshToken) {
      const data = await call(() =>
        api().POST('/auth/refresh', { body: { refresh_token: refreshToken } })
      );
      return toSignIn(required(data).data);
    },

    async logout(accessToken) {
      try {
        await call(() => api().POST('/auth/logout', bearer(accessToken)));
      } catch (e) {
        // Already signed out on the backend: fine, the cookies are cleared anyway.
        if (!(e instanceof AuthError) || e.code !== 'UNAUTHENTICATED') throw e;
      }
    },

    async me(accessToken) {
      try {
        const data = await call(() => api().GET('/auth/me', bearer(accessToken)));
        return toUser(required(data).data);
      } catch (e) {
        // 401 = token ended; 403 = vendor suspended or user deactivated meanwhile.
        if (e instanceof AuthError && (e.code === 'UNAUTHENTICATED' || e.status === 403))
          return null;
        throw e;
      }
    },

    async forgotPassword(identifier) {
      await call(() => api().POST('/auth/password/forgot', { body: { identifier } }));
    },

    async resetPassword(token, password) {
      await call(() =>
        api().POST('/auth/password/reset', {
          body: { token, password, password_confirmation: password }
        })
      );
    }
  };
}
