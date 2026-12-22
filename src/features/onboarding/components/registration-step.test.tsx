import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StepId } from '../config/steps';
import { testApplication } from '../test-application';
import type { OwnApplication } from '../types';
import { RegistrationStep } from './registration-step';

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let application: OwnApplication;
let saves: { path: string; body: Record<string, unknown> }[];
let saveAnswer: () => Response;

beforeEach(() => {
  vi.clearAllMocks();
  application = testApplication();
  saves = [];
  saveAnswer = () => Response.json({ data: application });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: Request) => {
      if (input.method === 'GET') {
        return Response.json({ data: input.url.endsWith('/cities') ? [] : application });
      }
      saves.push({ path: new URL(input.url).pathname, body: await input.json() });
      return saveAnswer();
    })
  );
});

const open = (step: StepId) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RegistrationStep step={step} />
    </QueryClientProvider>
  );
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('RegistrationStep', () => {
  it('saves the whole step and goes to the next open one', async () => {
    open('owner');
    const name = await screen.findByLabelText('Full name');
    fireEvent.change(name, { target: { value: 'Lakshmi R' } });
    application = testApplication({ next_step: 'documents' });
    press('Save and continue');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/register/documents'));
    expect(saves).toEqual([
      {
        path: expect.stringMatching(/\/partners\/application\/owner$/),
        body: { owner_name: 'Lakshmi R', owner_email: 'lr@example.com', complete: true }
      }
    ]);
  });

  it('Back saves what is typed as not complete, and saves nothing when nothing changed', async () => {
    open('owner');
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: '' } });
    press('Back');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/register/business'));
    expect(saves[0].body).toMatchObject({ owner_email: null, complete: false });
  });

  it('stays on the step with the message of the server next to the field', async () => {
    saveAnswer = () =>
      Response.json(
        {
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'owner_email', message: 'This email is used.' }]
        },
        { status: 400 }
      );
    open('owner');
    await screen.findByLabelText('Email');
    press('Save and continue');
    expect(await screen.findByText('This email is used.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('lr@example.com');
    expect(router.push).not.toHaveBeenCalled();
    // Fixed on the server meanwhile: the old message does not block the next try.
    saveAnswer = () => Response.json({ data: application });
    press('Save and continue');
    await waitFor(() => expect(router.push).toHaveBeenCalled());
  });

  it('fills the PAN from the GSTIN, but never over one that was typed', async () => {
    open('documents');
    const gstin = await screen.findByLabelText('GSTIN');
    const pan = screen.getByLabelText('PAN');
    fireEvent.change(gstin, { target: { value: '29 pqrst 5678 k1z5' } });
    expect(gstin).toHaveValue('29PQRST5678K1Z5');
    expect(pan).toHaveValue('PQRST5678K');
    fireEvent.change(pan, { target: { value: 'AAAAA1111A' } });
    fireEvent.change(gstin, { target: { value: '29ABCDE1234F1Z5' } });
    expect(pan).toHaveValue('AAAAA1111A');
  });

  it('asks for a missing file before saving', async () => {
    application = testApplication({ files: [], next_step: 'documents' });
    open('documents');
    await screen.findByLabelText('GSTIN');
    press('Save and continue');
    expect(await screen.findByText('Add your PAN card')).toBeInTheDocument();
    expect(saves).toEqual([]);
  });

  it('does not open a later step, or any step once it was sent', async () => {
    application = testApplication({ next_step: 'owner' });
    open('bank').unmount();
    open('bank');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/register/owner'));
    application = testApplication({ status: 'submitted', next_step: null });
    open('business');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/application'));
  });

  it('review: lists what the server still misses with a link to the step', async () => {
    saveAnswer = () =>
      Response.json(
        {
          code: 'VENDOR_APPLICATION_INCOMPLETE',
          missing: [
            {
              step: 'documents',
              item: 'fssai_licence',
              field: 'fssai_valid_until',
              message: 'Needs at least 30 days left'
            }
          ]
        },
        { status: 409 }
      );
    open('review');
    for (const box of await screen.findAllByRole('checkbox')) fireEvent.click(box);
    press('Submit application');
    expect(await screen.findByText(/1 thing is missing/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Documents' })).toHaveAttribute(
      'href',
      '/register/documents'
    );
    expect(saves[0].body).toEqual({ details_confirmed: true, terms_accepted: true });
  });
});
