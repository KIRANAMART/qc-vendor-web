import { describe, expect, it } from 'vitest';
import { identifierSchema, maskIdentifier, normaliseIdentifier } from './identifier';
import { loginSchema } from './login';
import { resetPasswordFormSchema } from './reset-password';

describe('identifier', () => {
  it('accepts a 10-digit mobile in any common format and lower-cases email', () => {
    expect(normaliseIdentifier(' 98450 12101 ')).toBe('9845012101');
    expect(normaliseIdentifier('+91 98450-12101')).toBe('9845012101');
    expect(identifierSchema.parse('Ramesh@SharmaKirana.in ')).toBe('ramesh@sharmakirana.in');
  });

  it('rejects short numbers, numbers starting 0-5 and broken emails', () => {
    for (const bad of ['98450', '1845012101', 'ramesh@', '']) {
      expect(identifierSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('masks the login id for the "check your phone" screen', () => {
    expect(maskIdentifier('9845012101')).toBe('98XXXXX101');
    expect(maskIdentifier('ramesh@sharmakirana.in')).toBe('ra***@sharmakirana.in');
  });
});

const check = (password: string, confirm = password) =>
  resetPasswordFormSchema.safeParse({ password, confirm });

describe('login and reset forms', () => {
  it('needs a password at login but no rules', () => {
    expect(
      loginSchema.safeParse({ identifier: '9845012101', password: 'x', remember: false }).success
    ).toBe(true);
    const empty = loginSchema.safeParse({
      identifier: '9845012101',
      password: '',
      remember: false
    });
    expect(empty.error?.issues[0].message).toBe('Enter your password');
  });

  it('new password: 10+, upper + lower, number, and must match', () => {
    expect(check('Kirana2026x').success).toBe(true);
    expect(check('Kirana26').success).toBe(false);
    expect(check('kirana20266').success).toBe(false);
    expect(check('KiranaMartX').success).toBe(false);
    expect(check('Kirana2026x', 'Kirana2025x').error?.issues[0].message).toBe(
      'Passwords do not match'
    );
  });
});
