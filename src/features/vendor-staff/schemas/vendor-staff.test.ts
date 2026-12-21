import { describe, expect, it } from 'vitest';
import { deactivateSchema } from './deactivate';
import { toStaffPayload, vendorStaffSchema } from './vendor-staff';

const valid = { name: 'Vikas Yadav', phone: '97310 45520', email: '', role: 'packer' as const };
const messages = (values: Partial<typeof valid> | Record<string, string>) =>
  vendorStaffSchema.safeParse({ ...valid, ...values }).error?.issues.map((i) => i.message) ?? [];

describe('vendor staff form', () => {
  it('accepts a valid packer and sends +91 and a null email', () => {
    expect(toStaffPayload(valid)).toEqual({
      name: 'Vikas Yadav',
      phone: '+919731045520',
      email: null,
      role: 'packer'
    });
    expect(toStaffPayload({ ...valid, email: ' Vikas@Store.IN ' }).email).toBe('vikas@store.in');
  });

  it('shows the wireframe messages', () => {
    expect(messages({ name: '' })).toEqual(['Enter the full name']);
    expect(messages({ name: 'V' })).toEqual(['Name must be 2-80 characters']);
    expect(messages({ phone: '12345' })).toEqual(['Enter a 10-digit mobile number starting 6-9']);
    expect(messages({ phone: '5731045520' })).toEqual([
      'Enter a 10-digit mobile number starting 6-9'
    ]);
    expect(messages({ email: 'vikas@' })).toEqual(['Enter a valid email']);
    expect(messages({ role: '' })).toEqual(['Pick a role']);
  });

  it('never offers owner as a role', () => {
    expect(messages({ role: 'owner' })).not.toEqual([]);
  });

  it('deactivate needs a reason', () => {
    expect(deactivateSchema.safeParse({ reason: ' ' }).success).toBe(false);
    expect(deactivateSchema.safeParse({ reason: 'Left the job' }).success).toBe(true);
  });
});
