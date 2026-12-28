import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { mockBackend } from '@/lib/api/mock-backend';
import { resetMockCatalog } from '@/lib/api/mock-catalog-store';
import { resetMockPricing } from '@/lib/api/mock-pricing-store';
import { resetMockStock } from '@/lib/api/mock-stock-store';
import { resetMockPartners } from '@/lib/api/mock-partners-store';
import { mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { MOCK_PASSWORD, resetMockState } from '@/lib/auth/adapters/mock-store';

export const OWNER = '9845012101'; // Sharma Kirana, three locations
export const DARK_STORE_OWNER = '9000000004'; // stock in our dark stores

interface Call {
  method: string;
  path: string;
  body: unknown;
}

/** Screens on the mock backend. `answer` takes the place of single answers, e.g. an error. */
export async function startBackend(
  who = OWNER,
  answer: (call: Call) => Response | undefined = () => undefined
) {
  resetMockState();
  resetMockPartners();
  resetMockCatalog();
  resetMockPricing();
  resetMockStock();
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  const { tokens } = await mockAuthAdapter.login(who, MOCK_PASSWORD, false);
  const writes: Call[] = [];
  /** Straight to the mock backend, e.g. to prepare something. */
  const send = (method: string, path: string, body?: unknown) =>
    mockBackend(
      new Request(`http://vendor.test/vendor/v1/${path}`, {
        method,
        ...(body !== undefined && { body: JSON.stringify(body) })
      }),
      path.split('?')[0].split('/'),
      tokens.accessToken,
      'req-1'
    );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname.split('/vendor/v1/')[1];
      const text = await request.clone().text();
      const call = { method: request.method, path, body: text ? JSON.parse(text) : undefined };
      if (call.method !== 'GET') writes.push(call);
      return answer(call) ?? mockBackend(request, path.split('/'), tokens.accessToken, 'req-1');
    })
  );
  return { writes, send, accessToken: tokens.accessToken };
}

export const show = (page: ReactNode) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
        })
      }
    >
      {page}
    </QueryClientProvider>
  );
