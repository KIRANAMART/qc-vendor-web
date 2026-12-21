import { describe, expect, it } from 'vitest';
import { lastSmsLink, mailHasLink, newTestMobile, newTestName, newUlid } from './dev-env';

const sms = (to: string, text: string) =>
  `[2026-12-21] dev.INFO: SMS (log driver) ${JSON.stringify({ to, message: text }).replaceAll('/', '\\/')}`;

describe('vendor dev e2e helpers (KAN-175)', () => {
  it('reads the newest link of one kind for one mobile from the SMS log', () => {
    const log = [
      sms('+916000000001', 'KiranaMart: set: https://vendor.x/set-password?token=old1'),
      sms('+916000000002', 'KiranaMart: set: https://vendor.x/set-password?token=other'),
      sms('+916000000001', 'KiranaMart: set: https://vendor.x/set-password?token=new1'),
      sms('+916000000001', 'KiranaMart: reset: https://vendor.x/reset-password?token=res1')
    ].join('\n');
    expect(lastSmsLink(log, '6000000001', 'set-password')).toBe(
      'https://vendor.x/set-password?token=new1'
    );
    expect(lastSmsLink(log, '6000000001', 'reset-password')).toBe(
      'https://vendor.x/reset-password?token=res1'
    );
    expect(lastSmsLink(log, '6999999999', 'set-password')).toBeNull();
  });

  it('finds a link in the quoted-printable mail log', () => {
    const log = '<a href=3D"https://vendor.x/reset-password?token=3Dres=\n111">';
    expect(mailHasLink(log, 'https://vendor.x/reset-password?token=res111')).toBe(true);
    expect(mailHasLink(log, 'https://vendor.x/reset-password?token=res222')).toBe(false);
  });

  it('makes valid test mobiles, letter-only names and ULIDs', () => {
    expect(newTestMobile()).toMatch(/^6\d{9}$/);
    expect(newTestName('Packer')).toMatch(/^Packer [A-J][a-j]{5}$/);
    expect(newUlid()).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
  });
});
