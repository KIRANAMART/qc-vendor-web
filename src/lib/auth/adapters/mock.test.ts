import { beforeEach, describe, expect, it } from 'vitest';
import { AuthError } from '../errors';
import { mockAuthAdapter as auth } from './mock';
import { MOCK_PASSWORD, resetMockState } from './mock-store';

const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return 'OK';
  } catch (e) {
    return e instanceof AuthError ? e.code : 'OTHER';
  }
};

describe('mock vendor auth', () => {
  beforeEach(() => resetMockState());

  it('signs in with mobile or email and returns role, permissions and vendor', async () => {
    const byPhone = await auth.login('9845012101', MOCK_PASSWORD, false);
    expect(byPhone.user).toMatchObject({ role: 'owner', vendorId: 'v_sharma' });
    expect(byPhone.user.permissions).toContain('staff.manage');
    const byEmail = await auth.login('ramesh@sharmakirana.in', MOCK_PASSWORD, true);
    expect(byEmail.tokens.refreshExpiresAt - byPhone.tokens.refreshExpiresAt).toBeGreaterThan(
      20 * 86_400
    );
    expect(await auth.me(byPhone.tokens.accessToken)).toMatchObject({ name: 'Ramesh Sharma' });
  });

  it('gives one answer for unknown, invited and wrong password; locks after 5', async () => {
    expect(await code(auth.login('9999999999', MOCK_PASSWORD, false))).toBe('INVALID_CREDENTIALS');
    expect(await code(auth.login('8095522019', MOCK_PASSWORD, false))).toBe('INVALID_CREDENTIALS');
    for (let i = 0; i < 4; i++) {
      expect(await code(auth.login('9900311874', 'nope', false))).toBe('INVALID_CREDENTIALS');
    }
    expect(await code(auth.login('9900311874', 'nope', false))).toBe('ACCOUNT_LOCKED');
    expect(await code(auth.login('9900311874', MOCK_PASSWORD, false))).toBe('ACCOUNT_LOCKED');
  });

  it('refuses deactivated staff and a paused store', async () => {
    expect(await code(auth.login('9886140032', MOCK_PASSWORD, false))).toBe('ACCOUNT_DISABLED');
    expect(await code(auth.login('9000000002', MOCK_PASSWORD, false))).toBe('VENDOR_SUSPENDED');
  });

  it('refresh tokens are single use', async () => {
    const { tokens } = await auth.login('9845012102', MOCK_PASSWORD, false);
    await auth.refresh(tokens.refreshToken);
    expect(await code(auth.refresh(tokens.refreshToken))).toBe('INVALID_REFRESH_TOKEN');
  });

  it('reset: rules, expired link, invite activates, other sessions end', async () => {
    const { tokens } = await auth.login('9731045520', MOCK_PASSWORD, false);
    expect(await code(auth.resetPassword('expired', 'Kirana-2026x'))).toBe('RESET_TOKEN_INVALID');
    expect(await code(auth.resetPassword('mock-reset:9731045520', 'short'))).toBe(
      'VALIDATION_FAILED'
    );
    await auth.resetPassword('mock-reset:9731045520', 'Kirana-2026x');
    expect(await auth.me(tokens.accessToken)).toBeNull();
    await auth.resetPassword('mock-invite:8095522019', 'Salman-2026x');
    expect((await auth.login('8095522019', 'Salman-2026x', false)).user.role).toBe('packer');
  });

  it('forgot password: 3 links per hour', async () => {
    for (let i = 0; i < 3; i++) expect(await code(auth.forgotPassword('9845012101'))).toBe('OK');
    expect(await code(auth.forgotPassword('9845012101'))).toBe('RATE_LIMITED');
    expect(await code(auth.forgotPassword('9999999999'))).toBe('OK'); // unknown: same answer
  });
});
