// Mock vendor auth (KAN-169), same rules and error codes as qc-backend KAN-163. Data and test
// logins: ./mock-store.ts.
import { AuthError } from '../errors';
import { newPasswordProblem } from '../password-policy';
import type { SignInResult, VendorAuthAdapter, VendorUser } from '../types';
import {
  ACCESS_TTL,
  LOCK_SECONDS,
  MAX_WRONG,
  REFRESH_TTL,
  REMEMBER_TTL,
  SUSPENDED_VENDORS,
  mockState,
  nowSeconds,
  revokeSessions,
  userForAccessToken,
  type MockVendorUser
} from './mock-store';

const PERMISSIONS: Record<VendorUser['role'], string[]> = {
  owner: [
    'staff.view',
    'staff.manage',
    'orders.view',
    'orders.manage',
    'orders.pack',
    'inventory.view',
    'inventory.manage',
    'profile.view',
    'profile.manage',
    'locations.view',
    'locations.switch',
    'locations.manage',
    'listings.view',
    'listings.manage',
    'prices.view',
    'prices.manage'
  ],
  manager: [
    'staff.view',
    'orders.view',
    'orders.manage',
    'orders.pack',
    'inventory.view',
    'inventory.manage',
    'profile.view',
    'locations.view',
    'locations.switch',
    'listings.view',
    'listings.manage',
    'prices.view',
    'prices.manage'
  ],
  packer: ['orders.view', 'orders.pack']
};

const token = (prefix: string) => `${prefix}${crypto.randomUUID().replaceAll('-', '')}`;

export function toVendorUser(u: MockVendorUser): VendorUser {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    permissions: PERMISSIONS[u.role],
    vendorId: u.vendorId
  };
}

function findByIdentifier(identifier: string): MockVendorUser | undefined {
  const id = identifier.trim().toLowerCase();
  const phone = /^\d{10}$/.test(id) ? `+91${id}` : id;
  for (const u of mockState().users.values()) {
    if (u.phone === phone || (u.email !== null && u.email === id)) return u;
  }
  return undefined;
}

function issue(user: MockVendorUser, remember: boolean): SignInResult {
  const s = mockState();
  const t = nowSeconds();
  const accessToken = token('mock_vat_');
  const refreshToken = token('mock_vrt_');
  const refreshExpiresAt = t + (remember ? REMEMBER_TTL : REFRESH_TTL);
  s.access.set(accessToken, { userId: user.id, expiresAt: t + ACCESS_TTL });
  s.refresh.set(refreshToken, { userId: user.id, expiresAt: refreshExpiresAt, remember });
  return {
    user: toVendorUser(user),
    tokens: { accessToken, accessExpiresAt: t + ACCESS_TTL, refreshToken, refreshExpiresAt }
  };
}

const wrong = () =>
  new AuthError('INVALID_CREDENTIALS', { message: 'Mobile/email or password is wrong.' });

export const mockAuthAdapter: VendorAuthAdapter = {
  async login(identifier, password, remember) {
    const s = mockState();
    const user = findByIdentifier(identifier);
    // Unknown login or invited user without a password: the same answer (no account hints).
    if (!user || user.password === null) throw wrong();

    const fails = s.fails.get(user.id) ?? { count: 0, lockedUntil: 0 };
    if (fails.lockedUntil > nowSeconds()) {
      throw new AuthError('ACCOUNT_LOCKED', {
        message: 'Too many wrong tries.',
        retryAfter: fails.lockedUntil - nowSeconds()
      });
    }
    if (user.password !== password) {
      fails.count += 1;
      if (fails.count >= MAX_WRONG) {
        fails.count = 0;
        fails.lockedUntil = nowSeconds() + LOCK_SECONDS;
        s.fails.set(user.id, fails);
        throw new AuthError('ACCOUNT_LOCKED', {
          message: 'Too many wrong tries.',
          retryAfter: LOCK_SECONDS
        });
      }
      s.fails.set(user.id, fails);
      throw wrong();
    }
    s.fails.delete(user.id);
    if (user.status === 'inactive') {
      throw new AuthError('ACCOUNT_DISABLED', { message: 'This login is deactivated.' });
    }
    if (SUSPENDED_VENDORS.has(user.vendorId)) {
      throw new AuthError('VENDOR_SUSPENDED', { message: 'This store account is paused.' });
    }
    user.lastLoginAt = new Date().toISOString();
    return issue(user, remember);
  },

  async refresh(refreshToken) {
    const s = mockState();
    const session = s.refresh.get(refreshToken);
    // Single use: the old token is gone after this call.
    s.refresh.delete(refreshToken);
    const user = session ? s.users.get(session.userId) : undefined;
    if (!session || session.expiresAt <= nowSeconds() || !user || user.status !== 'active') {
      throw new AuthError('INVALID_REFRESH_TOKEN', {
        message: 'Your session has ended. Sign in again.'
      });
    }
    if (SUSPENDED_VENDORS.has(user.vendorId)) {
      throw new AuthError('VENDOR_SUSPENDED', { message: 'This store account is paused.' });
    }
    return issue(user, session.remember);
  },

  async logout(accessToken) {
    const s = mockState();
    const session = s.access.get(accessToken);
    s.access.delete(accessToken);
    if (!session) return;
    // This device only: drop the newest refresh token of the user (mock has no device ids).
    for (const [t, r] of [...s.refresh].toReversed()) {
      if (r.userId === session.userId) {
        s.refresh.delete(t);
        break;
      }
    }
  },

  async me(accessToken) {
    const user = userForAccessToken(accessToken);
    return user ? toVendorUser(user) : null;
  },

  async forgotPassword(identifier) {
    const s = mockState();
    const key = identifier.trim().toLowerCase();
    const hourAgo = nowSeconds() - 3600;
    const recent = (s.forgot.get(key) ?? []).filter((t) => t > hourAgo);
    if (recent.length >= 3) {
      throw new AuthError('RATE_LIMITED', {
        message: 'Too many reset links asked for.',
        retryAfter: recent[0] + 3600 - nowSeconds()
      });
    }
    s.forgot.set(key, [...recent, nowSeconds()]);
    const user = findByIdentifier(identifier);
    if (user && user.status !== 'inactive') {
      console.warn(
        `[mock] reset link: /reset-password?token=mock-reset:${user.phone.replace('+91', '')}`
      );
    }
  },

  async resetPassword(resetToken, password) {
    const match = /^mock-(?:reset|invite):(\d{10})$/.exec(resetToken);
    const user = match ? findByIdentifier(match[1]) : undefined;
    if (!user || user.status === 'inactive') {
      throw new AuthError('RESET_TOKEN_INVALID', { message: 'This link has expired.' });
    }
    const problem = newPasswordProblem(password);
    if (problem) {
      throw new AuthError('VALIDATION_FAILED', { message: problem, fields: { password: problem } });
    }
    if (user.password === password) {
      const text = 'Use a password you have not used recently.';
      throw new AuthError('VALIDATION_FAILED', { message: text, fields: { password: text } });
    }
    user.password = password;
    if (user.status === 'invited') user.status = 'active';
    user.updatedAt = new Date().toISOString();
    mockState().fails.delete(user.id);
    // Reset signs out every session (IAM-W6.1).
    revokeSessions(user.id);
  }
};
