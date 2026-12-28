// In-memory /vendor/v1 staff API for AUTH_MODE=mock (KAN-169): same paths, rules and
// problem+json codes as qc-backend KAN-163 (docs/vendor-auth.md), so the screens work locally,
// in Playwright and on the dev cluster before the backend is deployed. Data: mock-store.ts.
import type { components } from '@kiranamart/api-vendor';
import {
  MAX_ACTIVE_STAFF,
  mockState,
  revokeSessions,
  userForAccessToken,
  type MockVendorUser
} from '@/lib/auth/adapters/mock-store';
import { toVendorUser } from '@/lib/auth/adapters/mock';
import { mockCatalog } from './mock-catalog';
import { mockPartners } from './mock-partners';
import { mockPricing } from './mock-pricing';
import { mockStock } from './mock-stock';
import { problem } from './problem';

type StaffResource = components['schemas']['VendorStaffResource'];
type FieldError = { field: string; message: string };

const ROLE_ORDER = { owner: 0, manager: 1, packer: 2 } as const;

function toResource(u: MockVendorUser): StaffResource {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    status: u.status,
    last_login_at: u.lastLoginAt,
    invited_at: u.invitedAt,
    deactivated_at: u.deactivatedAt,
    deactivation_reason: u.deactivationReason,
    created_at: u.createdAt,
    updated_at: u.updatedAt
  };
}

const json = (body: unknown, requestId: string, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'X-Request-Id': requestId, 'Cache-Control': 'no-store' }
  });

async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Same rules as qc-backend VendorStaffRequest. */
function validateStaff(body: Record<string, unknown>, ignoreId: string | null) {
  const errors: FieldError[] = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 120)
    errors.push({ field: 'name', message: 'The name field must be between 2 and 120 characters.' });

  const rawPhone = typeof body.phone === 'string' ? body.phone.replace(/[\s-]/g, '') : '';
  const phone = /^[6-9]\d{9}$/.test(rawPhone) ? `+91${rawPhone}` : rawPhone;
  const users = [...mockState().users.values()];
  if (!/^\+91[6-9]\d{9}$/.test(phone))
    errors.push({ field: 'phone', message: 'Enter a valid 10-digit mobile number.' });
  else if (users.some((u) => u.phone === phone && u.id !== ignoreId))
    errors.push({
      field: 'phone',
      message: 'This mobile number already has a vendor portal login.'
    });

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const email = rawEmail === '' ? null : rawEmail;
  if (email !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.push({ field: 'email', message: 'The email field must be a valid email address.' });
  else if (email !== null && users.some((u) => u.email === email && u.id !== ignoreId))
    errors.push({ field: 'email', message: 'The email has already been taken.' });

  const role: 'manager' | 'packer' | null =
    body.role === 'manager' || body.role === 'packer' ? body.role : null;
  if (!role) errors.push({ field: 'role', message: 'Choose manager or packer.' });
  return { errors, data: { name, phone, email, role: role ?? 'packer' } };
}

export async function mockBackend(
  req: Request,
  path: string[],
  accessToken: string,
  requestId: string
): Promise<Response> {
  const viewer = userForAccessToken(accessToken);
  if (!viewer) return problem(401, 'UNAUTHENTICATED', 'Unauthenticated.', { requestId });
  const permissions = toVendorUser(viewer).permissions;
  const deny = () =>
    problem(403, 'FORBIDDEN', 'You do not have permission to do this.', { requestId });
  const notFound = () => problem(404, 'NOT_FOUND', 'Not found.', { requestId });
  const s = mockState();
  const now = new Date().toISOString();

  if (path[0] === 'partners') {
    const body = await readBody(req);
    const { method } = req;
    return mockPartners({
      method,
      path: path.slice(1),
      body,
      user: viewer,
      permissions,
      requestId
    });
  }
  if (path[0] === 'catalog') {
    return mockCatalog({
      method: req.method,
      path: path.slice(1),
      query: new URL(req.url).searchParams,
      body: await readBody(req),
      user: viewer,
      permissions,
      requestId
    });
  }
  if (path[0] === 'pricing') {
    return mockPricing({
      method: req.method,
      path: path.slice(1),
      query: new URL(req.url).searchParams,
      body: await readBody(req),
      user: viewer,
      permissions,
      requestId
    });
  }
  if (path[0] === 'inventory') {
    return mockStock({
      method: req.method,
      path: path.slice(1),
      query: new URL(req.url).searchParams,
      body: await readBody(req),
      user: viewer,
      permissions,
      requestId
    });
  }
  if (path[0] !== 'access' || path[1] !== 'staff') return notFound();
  const [, , id, action] = path;
  const isWrite = req.method !== 'GET';
  if (!permissions.includes(isWrite ? 'staff.manage' : 'staff.view')) return deny();

  // List: own vendor only, owner first then by name (IAM-W6.2).
  if (!id) {
    if (req.method === 'GET') {
      const q = new URL(req.url).searchParams;
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const status = q.get('status');
      const role = q.get('role');
      const perPage = Math.min(100, Math.max(1, Number(q.get('per_page')) || 15));
      const page = Math.max(1, Number(q.get('page')) || 1);
      const all = [...s.users.values()]
        .filter((u) => u.vendorId === viewer.vendorId)
        .filter((u) => !status || u.status === status)
        .filter((u) => !role || u.role === role)
        .filter(
          (u) =>
            !search ||
            u.name.toLowerCase().includes(search) ||
            u.phone.includes(search) ||
            (u.email ?? '').includes(search)
        )
        .toSorted(
          (a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.name.localeCompare(b.name)
        );
      const lastPage = Math.max(1, Math.ceil(all.length / perPage));
      const slice = all.slice((page - 1) * perPage, page * perPage);
      const from = slice.length ? (page - 1) * perPage + 1 : null;
      return json(
        {
          data: slice.map(toResource),
          links: { first: null, last: null, prev: null, next: null },
          meta: {
            current_page: page,
            from,
            last_page: lastPage,
            links: [],
            path: null,
            per_page: perPage,
            to: from === null ? null : from + slice.length - 1,
            total: all.length
          }
        },
        requestId
      );
    }
    if (req.method === 'POST') {
      const { errors, data } = validateStaff(await readBody(req), null);
      if (errors.length)
        return problem(400, 'VALIDATION_FAILED', errors[0].message, { requestId, errors });
      const counted = [...s.users.values()].filter(
        (u) => u.vendorId === viewer.vendorId && u.status !== 'inactive'
      ).length;
      if (counted >= MAX_ACTIVE_STAFF) {
        return problem(
          409,
          'VENDOR_STAFF_LIMIT_REACHED',
          `A vendor can have at most ${MAX_ACTIVE_STAFF} active staff.`,
          { requestId }
        );
      }
      const user: MockVendorUser = {
        id: `vu_${s.nextId++}`,
        vendorId: viewer.vendorId,
        ...data,
        status: 'invited',
        password: null,
        lastLoginAt: null,
        invitedAt: now,
        deactivatedAt: null,
        deactivationReason: null,
        createdAt: now,
        updatedAt: now
      };
      s.users.set(user.id, user);
      console.warn(
        `[mock] invite SMS to ${user.phone}: /set-password?token=mock-invite:${user.phone.slice(3)}`
      );
      return json({ data: toResource(user) }, requestId, 201);
    }
    return notFound();
  }

  // Another vendor's id answers 404, never 403 (ids can't be probed).
  const target = s.users.get(id);
  if (!target || target.vendorId !== viewer.vendorId) return notFound();
  const ownerProtected = () =>
    problem(
      409,
      'VENDOR_OWNER_PROTECTED',
      'The store owner can only be changed by KiranaMart support.',
      { requestId }
    );

  if (!action && req.method === 'GET') return json({ data: toResource(target) }, requestId);
  if (!action && req.method === 'PATCH') {
    if (target.role === 'owner') return ownerProtected();
    const { errors, data } = validateStaff(await readBody(req), target.id);
    if (errors.length)
      return problem(400, 'VALIDATION_FAILED', errors[0].message, { requestId, errors });
    Object.assign(target, data, { updatedAt: now });
    return json({ data: toResource(target) }, requestId);
  }
  if (action === 'deactivate' && req.method === 'POST') {
    if (target.role === 'owner') return ownerProtected();
    if (target.status === 'inactive') {
      return problem(409, 'VENDOR_STAFF_ALREADY_INACTIVE', 'Already inactive.', { requestId });
    }
    const reason = (await readBody(req)).reason;
    if (typeof reason !== 'string' || reason.trim().length < 3) {
      const errors = [
        { field: 'reason', message: 'The reason field must be at least 3 characters.' }
      ];
      return problem(400, 'VALIDATION_FAILED', errors[0].message, { requestId, errors });
    }
    Object.assign(target, {
      status: 'inactive',
      deactivatedAt: now,
      deactivationReason: reason.trim(),
      updatedAt: now
    });
    revokeSessions(target.id);
    return json({ data: toResource(target) }, requestId);
  }
  if (action === 'reactivate' && req.method === 'POST') {
    if (target.status !== 'inactive') {
      return problem(409, 'VENDOR_STAFF_NOT_INACTIVE', 'This user is not inactive.', { requestId });
    }
    Object.assign(target, {
      status: target.password ? 'active' : 'invited',
      deactivatedAt: null,
      deactivationReason: null,
      updatedAt: now
    });
    return json({ data: toResource(target) }, requestId);
  }
  return notFound();
}
