import { describe, expect, it } from 'vitest';
import {
  lastSmsCode,
  lastSmsLink,
  lastSmsWith,
  mailHasLink,
  newTestMobile,
  newTestName,
  newUlid
} from './dev-env';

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

  it('reads the newest code for one mobile, not the digits of the number', () => {
    const log = [
      sms('+916000000001', '111111 is your KiranaMart code.'),
      sms('+916000000002', '222222 is your KiranaMart code.'),
      sms('+916000000001', '333333 is your KiranaMart code.'),
      sms('+916000000001', 'KiranaMart: we got your application VA-000131.')
    ].join('\n');
    expect(lastSmsCode(log, '6000000001')).toBe('333333');
    expect(lastSmsCode(log, '6999999999')).toBeNull();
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

describe('lastSmsWith', () => {
  const line = (mobile: string, message: string) =>
    `[2026-12-27] local.INFO: SMS (log driver) {"to":"+91${mobile}","message":"${message}"}`;

  it('takes the newest SMS to this number with the text', () => {
    const log = [
      line('6000000001', 'Rice is approved'),
      line('6000000002', 'Rice was not added'),
      line('6000000001', 'Your code is 123456')
    ].join('\n');
    expect(lastSmsWith(log, '6000000001', /Rice is approved/)).toContain('Rice is approved');
    expect(lastSmsWith(log, '6000000001', /was not added/)).toBeNull();
  });
});
