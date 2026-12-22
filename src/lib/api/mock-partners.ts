// In-memory /vendor/v1/partners/profile and /locations for AUTH_MODE=mock (KAN-321): same paths,
// rules and problem+json codes as qc-backend KAN-317 (docs/vendor-locations.md). The rules of the
// two forms are the forms' own schemas. Data: mock-partners-store.ts.
import {
  toLocationValues,
  type LocationValues,
  type LocationPayload
} from '@/features/locations/lib/values';
import { locationSchema } from '@/features/locations/schemas/location';
import { shopSchema } from '@/features/profile/schemas/shop';
import type { MockVendorUser } from '@/lib/auth/adapters/mock-store';
import {
  openingState,
  periodOf,
  toIso,
  indiaMoment,
  weekdayOf
} from '@/lib/opening-hours/calendar';
import {
  MOCK_TAKEN_SHOP_NAME,
  mockPartnersState,
  type Location,
  type MockLocation,
  type MockVendor,
  type Profile
} from './mock-partners-store';
import { problem } from './problem';

const MAX_LOCATIONS = 20;

interface Call {
  method: string;
  /** After "partners/". */
  path: string[];
  body: Record<string, unknown>;
  user: MockVendorUser;
  permissions: string[];
  requestId: string;
}

type Fail = (
  status: number,
  code: string,
  detail: string,
  extensions?: Record<string, unknown>
) => Response;

export function mockPartners(call: Call): Response {
  const { requestId, permissions, path, method, user } = call;
  const fail: Fail = (status, code, detail, extensions) =>
    problem(status, code, detail, { requestId, extensions });
  const can = (permission: string) => permissions.includes(permission);
  const vendor = mockPartnersState().vendors.get(user.vendorId);
  const [resource, id, action] = path;
  const needs =
    resource === 'profile'
      ? method === 'GET'
        ? 'profile.view'
        : 'profile.manage'
      : method === 'GET'
        ? 'locations.view'
        : action
          ? 'locations.switch'
          : 'locations.manage';
  if (!vendor || !['profile', 'locations'].includes(resource)) {
    return fail(404, 'NOT_FOUND', 'Not found.');
  }
  if (!can(needs)) return fail(403, 'FORBIDDEN', 'You do not have permission to do this.');
  return resource === 'profile'
    ? profileCall(call, vendor, fail)
    : locationCall(call, vendor, id, action, fail);
}

const send = (data: unknown, requestId: string, status = 200, meta?: object) =>
  Response.json(
    { data, ...(meta ? { meta } : {}) },
    { status, headers: { 'X-Request-Id': requestId, 'Cache-Control': 'no-store' } }
  );

type Issue = { path: PropertyKey[]; message: string };

const invalid = (issues: Issue[], requestId: string) =>
  problem(400, 'VALIDATION_FAILED', issues[0].message, {
    requestId,
    errors: issues.map(({ path, message }) => ({ field: path.join('.'), message }))
  });

const usesOwnLocations = ({ profile }: MockVendor) => profile.delivery_mode !== 'dark_store_stock';

function toProfile(vendor: MockVendor, user: MockVendorUser): Profile {
  const { profile, locations } = vendor;
  const isOwner = user.role === 'owner';
  return {
    ...profile,
    owner: isOwner ? profile.owner : null,
    bank_account: isOwner ? profile.bank_account : null,
    setup: {
      password_set: true,
      location_ready: usesOwnLocations(vendor)
        ? locations.some((location) => isReady(location))
        : locations.length > 0
    }
  };
}

function profileCall({ method, body, user, requestId }: Call, vendor: MockVendor, fail: Fail) {
  const { profile } = vendor;
  if (method !== 'PATCH') return send(toProfile(vendor, user), requestId);
  const checked = shopSchema.safeParse({
    ...body,
    contact_phone: String(body.contact_phone).replace(/^\+91/, '')
  });
  if (!checked.success) return invalid(checked.error.issues, requestId);
  if (body.version !== profile.version) {
    return fail(
      409,
      'VENDOR_VERSION_CONFLICT',
      'These details were changed. Reload and try again.'
    );
  }
  const { shop_name, contact_phone, contact_email } = checked.data;
  if (shop_name.toLowerCase() === MOCK_TAKEN_SHOP_NAME.toLowerCase()) {
    const message = 'Another shop in your city already uses this name.';
    return invalid([{ path: ['shop_name'], message }], requestId);
  }
  profile.shop = { name: shop_name, phone: `+91${contact_phone}`, email: contact_email };
  profile.version++;
  profile.updated_at = new Date().toISOString();
  return send(toProfile(vendor, user), requestId);
}

const isReady = ({ hours, radius_km }: Pick<MockLocation, 'hours' | 'radius_km'>) =>
  hours !== null && radius_km !== null;

function toLocation(location: MockLocation, ownDelivery: boolean, user: MockVendorUser): Location {
  const { on, switched, ...rest } = location;
  const status = !ownDelivery ? null : !isReady(location) ? 'setup' : on ? 'open' : 'closed';
  return {
    ...rest,
    status,
    switched: switched && {
      at: switched.at,
      by_name: switched.name,
      by_me: switched.userId === user.id
    },
    now: nowOf(location)
  };
}

function nowOf({ hours, closures }: MockLocation): Location['now'] {
  if (!hours) return null;
  const now = new Date();
  const { day } = indiaMoment(now);
  const { within, opens, closure } = openingState(hours, closures, now);
  const today = periodOf(hours.find(({ weekday }) => weekday === weekdayOf(day)));
  return {
    within_hours: within,
    closes_at: within && today && today.to < 1440 ? toIso({ day, minute: today.to }) : null,
    opens_at: opens && toIso(opens),
    closure_name: within ? null : (closure?.name ?? null)
  };
}

function locationCall(
  { method, body, user, requestId }: Call,
  vendor: MockVendor,
  id: string | undefined,
  action: string | undefined,
  fail: Fail
): Response {
  const ownDelivery = usesOwnLocations(vendor);
  const { locations } = vendor;
  const answer = (location: MockLocation, status = 200) =>
    send(toLocation(location, ownDelivery, user), requestId, status);

  if (!id && method === 'GET') {
    const sorted = locations.toSorted((a, b) => a.name.localeCompare(b.name));
    return send(
      sorted.map((location) => toLocation(location, ownDelivery, user)),
      requestId,
      200,
      { limit: MAX_LOCATIONS }
    );
  }
  const now = new Date().toISOString();
  if (!id && method === 'POST') {
    if (locations.length >= MAX_LOCATIONS) {
      return fail(409, 'LOCATION_LIMIT_REACHED', `You can have up to ${MAX_LOCATIONS} locations.`);
    }
    const issues = locationIssues(body, vendor);
    if (issues.length > 0) return invalid(issues, requestId);
    const location: MockLocation = {
      ...(body as unknown as LocationPayload),
      id: `loc_${mockPartnersState().nextId++}`,
      open_orders: 0,
      version: 1,
      created_at: now,
      updated_at: now,
      on: false,
      switched: null
    };
    locations.push(location);
    return answer(location, 201);
  }

  const location = locations.find((l) => l.id === id);
  if (!location) return fail(404, 'NOT_FOUND', 'Not found.');
  if (method === 'GET') return answer(location);

  if (action === 'switch-on' || action === 'switch-off') {
    if (!ownDelivery) {
      return fail(409, 'LOCATION_TAKES_NO_ORDERS', 'Your stock is in our dark stores.');
    }
    if (action === 'switch-on' && !isReady(location)) {
      return fail(
        409,
        'LOCATION_NOT_READY',
        'Finish setup first: set the opening hours and the delivery area.'
      );
    }
    const on = action === 'switch-on';
    if (location.on !== on) location.switched = { at: now, userId: user.id, name: user.name };
    location.on = on;
    return answer(location);
  }

  if (method === 'DELETE') {
    if (location.on) {
      return fail(409, 'LOCATION_SWITCHED_ON', 'This location takes orders. Switch it off first.');
    }
    if (location.open_orders > 0) {
      return fail(409, 'LOCATION_HAS_OPEN_ORDERS', 'Orders are still open at this location.', {
        open_orders: location.open_orders
      });
    }
    locations.splice(locations.indexOf(location), 1);
    return new Response(null, { status: 204, headers: { 'X-Request-Id': requestId } });
  }

  if (body.version !== location.version) {
    return fail(
      409,
      'LOCATION_VERSION_CONFLICT',
      'This location was changed on another device. Reload it and try again.'
    );
  }
  const issues = locationIssues(body, vendor, location);
  if (issues.length > 0) return invalid(issues, requestId);
  const { hours, radius_km, delivery_minutes, closures, ...address } =
    body as unknown as LocationPayload;
  Object.assign(
    location,
    address,
    // With stock in our dark stores the saved area and hours stay as they were.
    ownDelivery ? { hours, radius_km, delivery_minutes, closures } : {},
    { version: location.version + 1, updated_at: now }
  );
  return answer(location);
}

function locationIssues(
  body: Record<string, unknown>,
  vendor: MockVendor,
  saved?: MockLocation
): Issue[] {
  const values: LocationValues = toLocationValues(body as unknown as Location);
  const schema = locationSchema({
    ownDelivery: usesOwnLocations(vendor),
    takesOrders: saved?.on ?? false,
    city: vendor.profile.business.city,
    savedPin: saved ?? null
  });
  const issues: Issue[] = schema.safeParse(values).error?.issues ?? [];
  const name = values.name.trim().toLowerCase();
  if (vendor.locations.some((l) => l !== saved && l.name.toLowerCase() === name)) {
    issues.push({ path: ['name'], message: 'You already have a location with this name.' });
  }
  return issues;
}
