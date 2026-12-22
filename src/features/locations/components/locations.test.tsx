import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import type { MapAdapter, ShopMapProps } from '@/features/maps/types';
import { testLocation, testProfile } from '../test-data';
import type { OwnLocation } from '../types';
import { LocationCreate } from './location-create';
import { LocationEdit } from './location-edit';
import { Locations } from './locations';

const router = { push: vi.fn(), replace: vi.fn() };
const params = vi.hoisted(() => ({ current: '' }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(params.current)
}));

let locations: OwnLocation[];
let calls: { call: string; body?: Record<string, unknown> }[];
let answer: () => Response;

beforeEach(() => {
  vi.clearAllMocks();
  params.current = '';
  locations = [testLocation()];
  calls = [];
  answer = () => Response.json({ data: locations[0] });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname.replace(/^.*\/partners\//, '');
      if (request.method !== 'GET') {
        const text = await request.text();
        calls.push({
          call: `${request.method} ${path}`,
          body: text ? JSON.parse(text) : undefined
        });
        return answer();
      }
      if (path === 'profile') return Response.json({ data: testProfile() });
      if (path === 'locations') return Response.json({ data: locations, meta: { limit: 20 } });
      const found = locations.find(({ id }) => path === `locations/${id}`);
      return found ? Response.json({ data: found }) : Response.json({}, { status: 404 });
    })
  );
});

const show = (page: ReactNode, adapter?: MapAdapter) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MapAdapterProvider provider='fake' {...(adapter ? { adapter } : {})}>
        {page}
      </MapAdapterProvider>
    </QueryClientProvider>
  );
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const table = () => screen.findByRole('table', { name: 'Locations' });

describe('Locations', () => {
  it('switches on without asking', async () => {
    locations = [testLocation({ status: 'closed' })];
    show(<Locations canManage />);
    fireEvent.click(within(await table()).getByRole('switch'));
    await waitFor(() => expect(calls).toEqual([{ call: 'POST locations/loc_1/switch-on' }]));
  });

  it('asks before it stops orders, with the open ones', async () => {
    locations = [testLocation({ open_orders: 2 })];
    show(<Locations canManage={false} />);
    fireEvent.click(within(await table()).getByRole('switch'));
    expect(await screen.findByText(/The 2 open orders still have to be/)).toBeInTheDocument();
    expect(calls).toEqual([]);
    fireEvent.click(button('Stop orders'));
    await waitFor(() => expect(calls[0].call).toBe('POST locations/loc_1/switch-off'));
  });

  it('a manager can switch, but not add, edit or remove', async () => {
    show(<Locations canManage={false} />);
    const list = within(await table());
    expect(list.getByRole('link', { name: 'JP Nagar' })).toHaveAttribute(
      'href',
      '/locations/loc_1'
    );
    expect(list.queryByRole('button', { name: /^Actions/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Add location' })).not.toBeInTheDocument();
  });

  it('shows only the address when the stock is in our dark stores', async () => {
    locations = [testLocation({ status: null })];
    show(<Locations canManage />);
    const list = within(await table());
    expect(list.getByText('From our dark stores')).toBeInTheDocument();
    expect(list.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'View' })).not.toBeInTheDocument();
  });

  it('map: names the location without an area', async () => {
    params.current = 'view=map';
    locations = [
      testLocation(),
      testLocation({ id: 'loc_2', name: 'Banashankari', status: 'setup', radius_km: null })
    ];
    show(<Locations canManage />);
    expect(
      await screen.findByRole('img', { name: 'Map of your delivery areas: JP Nagar 3 km' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Banashankari is not on the map/)).toBeInTheDocument();
  });
});

describe('LocationCreate', () => {
  it('starts with the shop address, suggests an area with the pin, and draws it', async () => {
    locations = [];
    answer = () => Response.json({ data: testLocation({ status: 'setup', hours: null }) });
    const { container } = show(<LocationCreate />);
    expect(await screen.findByLabelText('Building and street')).toHaveValue('18, 11th Main Road');
    expect(screen.getByLabelText('Deliver up to (km)')).toBeDisabled();

    fireEvent.keyDown(button(/^Map/), { key: 'ArrowUp' });
    expect(screen.getByLabelText('Deliver up to (km)')).toHaveValue('3');
    const circle = () => container.querySelector('[data-circle="area"]')?.getAttribute('data-km');
    expect(circle()).toBe('3');
    fireEvent.change(screen.getByLabelText('Deliver up to, slider'), { target: { value: '4.5' } });
    expect(circle()).toBe('4.5');

    fireEvent.click(button('Add location'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/locations'));
    expect(calls[0]).toMatchObject({
      call: 'POST locations',
      body: { radius_km: 4.5, delivery_minutes: 45, hours: null, closures: [], landmark: null }
    });
  });

  it('without a map the position is typed; Try again only after a map failed', async () => {
    const BrokenMap = ({ onFail }: ShopMapProps) => (
      <button type='button' onClick={onFail}>
        break
      </button>
    );
    show(<LocationCreate />, {
      ShopMap: BrokenMap,
      AreaMap: () => null,
      searchAddress: async () => []
    });
    fireEvent.click(await screen.findByRole('button', { name: 'break' }));
    expect(screen.getByText("The map didn't load")).toBeInTheDocument();
    type('Latitude', '12.9255');
    type('Longitude', '77.5468');
    expect(screen.getByLabelText('Deliver up to (km)')).toBeEnabled();
    fireEvent.click(button('Try again'));
    expect(button('break')).toBeInTheDocument();
  });
});

describe('LocationEdit', () => {
  const edit = async () => {
    const view = show(<LocationEdit id='loc_1' />);
    await screen.findByLabelText('Location name');
    return view;
  };

  it('sends the whole form with the version', async () => {
    await edit();
    expect(button('Save changes')).toBeDisabled();
    type('Location name', 'JP Nagar 2');
    fireEvent.click(button('Save changes'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/locations'));
    expect(calls[0].body).toMatchObject({
      name: 'JP Nagar 2',
      version: 4,
      radius_km: 3,
      hours: locations[0].hours
    });
  });

  it('asks before a smaller area is saved', async () => {
    const { container } = await edit();
    type('Deliver up to (km)', '2');
    expect(container.querySelector('[data-circle="saved"]')).toBeInTheDocument();
    fireEvent.click(button('Save changes'));
    expect(await screen.findByText('Deliver to a smaller area?')).toBeInTheDocument();
    expect(calls).toEqual([]);
    fireEvent.click(button('Save smaller area'));
    await waitFor(() => expect(calls[0].body).toMatchObject({ radius_km: 2 }));
  });

  it('goes to the list with the ready message once hours and area are there', async () => {
    locations = [testLocation({ status: 'setup' })];
    answer = () => Response.json({ data: testLocation({ status: 'closed' }) });
    await edit();
    expect(screen.getByText('Not ready yet.')).toBeInTheDocument();
    type('Location name', 'JP Nagar 2');
    fireEvent.click(button('Save changes'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/locations?ready=loc_1'));
  });

  it('puts messages of the server at their field', async () => {
    answer = () =>
      Response.json(
        {
          code: 'VALIDATION_FAILED',
          errors: [
            { field: 'name', message: 'You already have a location with this name.' },
            { field: 'hours.1.closes_at', message: 'Pick a time in steps of 15 minutes.' }
          ]
        },
        { status: 400 }
      );
    await edit();
    type('Location name', 'Jayanagar');
    fireEvent.click(button('Save changes'));
    expect(
      await screen.findByText('You already have a location with this name.')
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Tuesday' })).getByText(/steps of 15 minutes/)
    ).toBeInTheDocument();
  });

  it('changed on another device: locked with Reload', async () => {
    answer = () => Response.json({ code: 'LOCATION_VERSION_CONFLICT' }, { status: 409 });
    await edit();
    type('Deliver up to (km)', '4');
    fireEvent.click(button('Save changes'));
    expect(await screen.findByText(/changed on another device/)).toBeInTheDocument();
    expect(screen.getByLabelText('Location name')).toBeDisabled();
    locations = [testLocation({ version: 5, radius_km: 6 })];
    fireEvent.click(button('Reload'));
    await waitFor(() => expect(screen.getByLabelText('Deliver up to (km)')).toHaveValue('6'));
  });

  it('adds closed days to the form without saving the location', async () => {
    await edit();
    fireEvent.click(button('Add closed days'));
    type('Name', 'Pongal');
    const day = screen.getByLabelText('First day').getAttribute('max')!;
    type('First day', day);
    fireEvent.click(button('Add'));
    expect(await screen.findByRole('button', { name: 'Remove Pongal' })).toBeInTheDocument();
    expect(calls).toEqual([]);
    fireEvent.click(button('Save changes'));
    await waitFor(() =>
      expect(calls[0].body).toMatchObject({
        closures: [{ name: 'Pongal', starts_on: day, ends_on: day }]
      })
    );
  });

  it('an unknown location is not found', async () => {
    show(<LocationEdit id='other' />);
    expect(await screen.findByRole('heading', { name: 'Location not found' })).toBeInTheDocument();
  });
});
