// What a customer gets for a place: the public check of the customer API (KAN-261, KAN-317).
import { expect, type APIRequestContext } from '@playwright/test';
import { API_URL } from './dev-env';

export interface Point {
  latitude: number;
  longitude: number;
}
export interface DeliveringLocation {
  id: string;
  shop_name: string;
  open_now: boolean;
  eta_minutes: number;
}

const METRES_PER_DEGREE = 111_320;

/** The place `km` east of a point. */
export const eastOf = ({ latitude, longitude }: Point, km: number): Point => ({
  latitude,
  longitude: longitude + (km * 1000) / (METRES_PER_DEGREE * Math.cos((latitude * Math.PI) / 180))
});

/** The vendor locations that deliver to this place. */
export async function vendorsDeliveringTo(
  request: APIRequestContext,
  { latitude, longitude }: Point
): Promise<DeliveringLocation[]> {
  const answer = await request.post(`${API_URL}/customer/v1/stores/serviceability/check`, {
    data: { latitude, longitude },
    headers: { Accept: 'application/json' }
  });
  expect(answer.status(), await answer.text()).toBe(200);
  const { data } = (await answer.json()) as { data: { vendor_locations: DeliveringLocation[] } };
  return data.vendor_locations;
}
