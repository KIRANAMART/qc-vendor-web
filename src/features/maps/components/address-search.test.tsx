import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FoundPlace, PlaceFinder } from '../types';
import { AddressSearch } from './address-search';

const near = { latitude: 12.9716, longitude: 77.5946 };
const found: FoundPlace = { point: near, street: 'MG Road', area: null, pincode: null };
const suggest = vi.fn<PlaceFinder['suggest']>();
const details = vi.fn<PlaceFinder['details']>();
const onPick = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  suggest.mockResolvedValue([{ id: 'p1', title: 'MG Road', subtitle: 'Bengaluru' }]);
  details.mockResolvedValue(found);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddressSearch places={{ suggest, details }} near={near} onPick={onPick} />
    </QueryClientProvider>
  );
});
const box = () => screen.getByRole('combobox');
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const pickFirst = async () => fireEvent.click(await screen.findByRole('option'));

describe('AddressSearch', () => {
  it('typing and picking are one session, the next search is a new one', async () => {
    type('mg road');
    await pickFirst();
    await waitFor(() => expect(onPick).toHaveBeenCalledWith(found));
    const session = suggest.mock.calls[0]![2];
    expect(session).toMatch(/^[\w-]{36}$/);
    expect(details).toHaveBeenCalledWith('p1', session);
    expect(box()).toHaveValue('MG Road');

    type('brigade');
    await waitFor(() => expect(suggest).toHaveBeenCalledTimes(2));
    expect(suggest.mock.calls[1]![2]).not.toBe(session);
  });

  it('typing on drops the answer for an earlier pick', async () => {
    let answer: (place: FoundPlace) => void = () => undefined;
    details.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    type('mg road');
    await pickFirst();
    expect(screen.getByText('Opening the address…')).toBeInTheDocument();
    type('brigade');
    answer(found);
    await waitFor(() => expect(suggest).toHaveBeenCalledTimes(2));
    expect(onPick).not.toHaveBeenCalled();
  });

  it('says so when a search or an address does not open', async () => {
    details.mockRejectedValue(new Error('no'));
    type('mg road');
    await pickFirst();
    expect(await screen.findByText(/^Couldn't open this address/)).toBeInTheDocument();
    suggest.mockRejectedValue(new Error('no'));
    type('brigade');
    expect(await screen.findByText(/^Couldn't search now/)).toBeInTheDocument();
    expect(onPick).not.toHaveBeenCalled();
  });
});
