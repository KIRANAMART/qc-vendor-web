import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from './login-form';

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function renderForm(next: string | null = null) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LoginForm next={next} notice={null} />
    </QueryClientProvider>
  );
}

async function submit(identifier: string, password: string) {
  fireEvent.change(screen.getByLabelText('Mobile or email'), { target: { value: identifier } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginForm', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.replace.mockReset();
  });

  it('checks the fields before sending anything', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    renderForm();
    await submit('98450', '');
    expect(
      await screen.findByText('Enter a 10-digit mobile number or a valid email')
    ).toBeVisible();
    expect(screen.getByText('Enter your password')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends the normalised login and goes to ?next= or the role home', async () => {
    const fetch = vi.fn(async () => json(200, { user: {}, home: '/orders' }));
    vi.stubGlobal('fetch', fetch);
    renderForm('/staff');
    await submit('+91 98450 12101', 'Vendor-Pass-123');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/staff'));
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body).toEqual({
      identifier: '9845012101',
      password: 'Vendor-Pass-123',
      remember: false
    });
  });

  it('wrong password: generic message and the password is cleared', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json(401, { code: 'INVALID_CREDENTIALS', message: 'x' }))
    );
    renderForm();
    await submit('9845012101', 'nope');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mobile/email or password is wrong. 5 wrong tries lock sign-in for 15 minutes.'
    );
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('locked: warning with the time and Sign in disabled', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json(423, { code: 'ACCOUNT_LOCKED', message: 'x', retry_after: 840 }))
    );
    renderForm();
    await submit('9845012101', 'nope');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in is locked for 14 min');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled());
    expect(screen.getByRole('link', { name: 'Reset your password' })).toHaveAttribute(
      'href',
      '/forgot-password'
    );
  });
});
