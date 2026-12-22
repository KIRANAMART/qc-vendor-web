// In-memory vendor data for AUTH_MODE=mock (KAN-169): local development, Playwright and the dev
// cluster until the backend (KAN-163) is deployed there. Shared by the mock auth adapter and the
// mock /vendor/v1 backend (src/lib/api/mock-backend.ts), one Node process. Never used with
// APP_ENV=production (config.ts refuses mock mode there).
//
// Test data (password for every active login: Vendor-Pass-123):
//   Sharma Kirana, HSR Layout: Ramesh Sharma (owner) 98450 12101 / ramesh@sharmakirana.in,
//     Sunita Sharma (manager) 98450 12102, Vikas Yadav (packer) 97310 45520,
//     Pooja Naik (packer) 99003 11874, Salman Khan (packer, invited), Deepak Rao (packer, inactive).
//   Fresh Mart (owner only, empty staff list): Anil Kumar 90000 00003.
//   Green Basket (stock in our dark stores, KAN-321): Farah Ali 90000 00004.
//   Paused store (vendor suspended): 90000 00002.
//   Links: /reset-password?token=mock-reset:<10-digit mobile>, token "expired" = invalid link.
import type { VendorRole } from '../types';

export const MOCK_PASSWORD = 'Vendor-Pass-123';
export const MOCK_VENDOR_NAMES: Record<string, string> = {
  v_sharma: 'Sharma Kirana, HSR Layout',
  v_fresh: 'Fresh Mart, Indiranagar',
  v_dark: 'Green Basket',
  v_paused: 'Paused Store'
};
export const SUSPENDED_VENDORS = new Set(['v_paused']);

export const ACCESS_TTL = 15 * 60;
export const REFRESH_TTL = 7 * 24 * 60 * 60;
export const REMEMBER_TTL = 30 * 24 * 60 * 60;
export const MAX_WRONG = 5;
export const LOCK_SECONDS = 15 * 60;
export const MAX_ACTIVE_STAFF = 20;

export type MockStatus = 'invited' | 'active' | 'inactive';

export interface MockVendorUser {
  id: string;
  vendorId: string;
  name: string;
  phone: string;
  email: string | null;
  role: VendorRole;
  status: MockStatus;
  password: string | null;
  lastLoginAt: string | null;
  invitedAt: string | null;
  deactivatedAt: string | null;
  deactivationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockState {
  users: Map<string, MockVendorUser>;
  fails: Map<string, { count: number; lockedUntil: number }>;
  forgot: Map<string, number[]>;
  access: Map<string, { userId: string; expiresAt: number }>;
  refresh: Map<string, { userId: string; expiresAt: number; remember: boolean }>;
  nextId: number;
}

const day = (d: string) => `2026-12-${d}T04:30:00.000Z`;

function seed(): MockState {
  const users = new Map<string, MockVendorUser>();
  const add = (
    id: string,
    vendorId: string,
    name: string,
    phone: string,
    role: VendorRole,
    status: MockStatus,
    created: string,
    extra: Partial<MockVendorUser> = {}
  ) =>
    users.set(id, {
      id,
      vendorId,
      name,
      phone: `+91${phone}`,
      email: null,
      role,
      status,
      password: status === 'invited' ? null : MOCK_PASSWORD,
      lastLoginAt: status === 'active' ? day('20') : null,
      invitedAt: day(created),
      deactivatedAt: null,
      deactivationReason: null,
      createdAt: day(created),
      updatedAt: day(created),
      ...extra
    });
  add('vu_1', 'v_sharma', 'Ramesh Sharma', '9845012101', 'owner', 'active', '01', {
    email: 'ramesh@sharmakirana.in'
  });
  add('vu_2', 'v_sharma', 'Sunita Sharma', '9845012102', 'manager', 'active', '03', {
    email: 'sunita@sharmakirana.in'
  });
  add('vu_3', 'v_sharma', 'Vikas Yadav', '9731045520', 'packer', 'active', '05');
  add('vu_4', 'v_sharma', 'Pooja Naik', '9900311874', 'packer', 'active', '10');
  add('vu_5', 'v_sharma', 'Salman Khan', '8095522019', 'packer', 'invited', '19');
  add('vu_6', 'v_sharma', 'Deepak Rao', '9886140032', 'packer', 'inactive', '02', {
    lastLoginAt: day('12'),
    deactivatedAt: day('12'),
    deactivationReason: 'Left the job'
  });
  add('vu_7', 'v_fresh', 'Anil Kumar', '9000000003', 'owner', 'active', '04');
  add('vu_8', 'v_paused', 'Paused Owner', '9000000002', 'owner', 'active', '04');
  add('vu_9', 'v_dark', 'Farah Ali', '9000000004', 'owner', 'active', '04');
  add('vu_10', 'v_dark', 'Nisha Roy', '9000000005', 'packer', 'active', '06');
  return {
    users,
    fails: new Map(),
    forgot: new Map(),
    access: new Map(),
    refresh: new Map(),
    nextId: 11
  };
}

const globalState = globalThis as unknown as { qcVendorMock?: MockState };

export function mockState(): MockState {
  globalState.qcVendorMock ??= seed();
  return globalState.qcVendorMock;
}

/** Tests only: start again from the seeded users. */
export function resetMockState(): void {
  globalState.qcVendorMock = seed();
}

export const nowSeconds = () => Math.floor(Date.now() / 1000);

/** The user behind a live mock access token, or null. */
export function userForAccessToken(accessToken: string): MockVendorUser | null {
  const s = mockState();
  const session = s.access.get(accessToken);
  if (!session || session.expiresAt <= nowSeconds()) return null;
  const user = s.users.get(session.userId);
  if (!user || user.status !== 'active' || SUSPENDED_VENDORS.has(user.vendorId)) return null;
  return user;
}

/** Ends every session of a user (deactivate, password reset). */
export function revokeSessions(userId: string): void {
  const s = mockState();
  for (const [token, session] of s.access) if (session.userId === userId) s.access.delete(token);
  for (const [token, session] of s.refresh) if (session.userId === userId) s.refresh.delete(token);
}
