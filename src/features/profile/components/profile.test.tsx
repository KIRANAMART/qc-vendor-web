import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { testProfile } from '@/features/locations/test-data';
import type { OwnProfile } from '../types';
import { BusinessProfile } from './business-profile';
import { ShopEdit } from './shop-edit';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let profile: OwnProfile;
let saves: unknown[];
let saveAnswer: () => Response;

beforeEach(() => {
  vi.clearAllMocks();
  profile = testProfile();
  saves = [];
  saveAnswer = () => Response.json({ data: profile });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      if (request.method === 'GET') return Response.json({ data: profile });
      saves.push(await request.json());
      return saveAnswer();
    })
  );
});

const show = (page: ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
const button = (name: string) => screen.getByRole('button', { name });

describe('BusinessProfile', () => {
  it('shows the owner everything, the bank account masked', async () => {
    show(<BusinessProfile canManage />);
    expect(await screen.findByText('Vendor number VN-000012')).toBeInTheDocument();
    expect(screen.getByText('•••••• 7788')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Owner' })).toBeInTheDocument();
    expect(screen.queryByText('Get ready to sell')).not.toBeInTheDocument();
  });

  it('shows a manager neither owner nor bank account', async () => {
    profile = testProfile({ owner: null, bank_account: null });
    show(<BusinessProfile canManage={false} />);
    await screen.findByText('Business details');
    expect(screen.queryByRole('heading', { name: 'Owner' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Bank account' })).not.toBeInTheDocument();
  });

  it('tells a new vendor what is left', async () => {
    profile = testProfile({ setup: { password_set: true, location_ready: false } });
    show(<BusinessProfile canManage />);
    expect(await screen.findByText('Get ready to sell')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to locations' })).toHaveAttribute(
      'href',
      '/locations'
    );
  });
});

describe('ShopEdit', () => {
  const type = async (label: string, value: string) =>
    fireEvent.change(await screen.findByLabelText(label), { target: { value } });

  it('saves the three fields with the version', async () => {
    show(<ShopEdit />);
    expect(await screen.findByLabelText('Shop name')).toHaveValue('Jayanagar Fresh');
    expect(button('Save changes')).toBeDisabled();
    await type('Shop name', 'Jayanagar Foods');
    fireEvent.click(button('Save changes'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/profile'));
    expect(saves).toEqual([
      {
        shop_name: 'Jayanagar Foods',
        contact_phone: '+918000000012',
        contact_email: 'hello@example.com',
        version: 2
      }
    ]);
  });

  it('shows a taken name next to the field and can be sent again', async () => {
    const message = 'Another shop in your city already uses this name.';
    saveAnswer = () =>
      Response.json(
        { code: 'VALIDATION_FAILED', errors: [{ field: 'shop_name', message }] },
        { status: 400 }
      );
    show(<ShopEdit />);
    await type('Shop name', 'Daily Needs Corner');
    fireEvent.click(button('Save changes'));
    expect(await screen.findByText(message)).toBeInTheDocument();
    saveAnswer = () => Response.json({ data: profile });
    fireEvent.click(button('Save changes'));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
  });

  it('changed by others: locked until Reload, then starts from the new details', async () => {
    saveAnswer = () => Response.json({ code: 'VENDOR_VERSION_CONFLICT' }, { status: 409 });
    show(<ShopEdit />);
    await type('Shop name', 'Mine');
    fireEvent.click(button('Save changes'));
    expect(await screen.findByText(/changed by someone else/)).toBeInTheDocument();
    expect(screen.getByLabelText('Shop name')).toHaveValue('Mine');
    expect(screen.getByLabelText('Shop name')).toBeDisabled();
    profile = testProfile({ version: 3, shop: { ...profile.shop, name: 'Theirs' } });
    fireEvent.click(button('Reload'));
    await waitFor(() => expect(screen.getByLabelText('Shop name')).toHaveValue('Theirs'));
    expect(screen.getByLabelText('Shop name')).toBeEnabled();
  });

  it('asks before typed changes are lost', async () => {
    show(<ShopEdit />);
    await type('Shop name', 'Jayanagar Foods');
    fireEvent.click(button('Cancel'));
    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    fireEvent.click(button('Discard'));
    expect(router.push).toHaveBeenCalledWith('/profile');
  });
});
