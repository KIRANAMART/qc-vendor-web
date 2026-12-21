'use client';

import { Toaster } from '@kiranamart/ui-web';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { handleSessionExpired } from '@/lib/api/session-expired';

/**
 * Client providers: TanStack Query + toasts. Queries retry only network/5xx errors (max 2),
 * mutations never (a login or "add staff" must not repeat). A 401 anywhere refreshes the session.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: handleSessionExpired }),
        mutationCache: new MutationCache({ onError: handleSessionExpired }),
        defaultOptions: {
          mutations: { retry: false },
          queries: {
            staleTime: 30_000,
            retry: (count, error) =>
              count < 2 && (!(error instanceof ApiError) || error.isRetryable)
          }
        }
      })
  );
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster position='top-center' />
    </QueryClientProvider>
  );
}
