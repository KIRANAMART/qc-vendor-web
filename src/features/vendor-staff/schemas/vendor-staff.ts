import { z } from 'zod';

const NAME = /^[\p{L}][\p{L} .'-]*$/u;

/** Add / edit staff form (IAM-W6.3). Same rules as the backend VendorStaffRequest, stricter name. */
export const vendorStaffSchema = z.object({
  // One message at a time, in the wireframe's order.
  name: z
    .string()
    .trim()
    .superRefine((v, ctx) => {
      const message =
        v === ''
          ? 'Enter the full name'
          : v.length < 2 || v.length > 80
            ? 'Name must be 2-80 characters'
            : NAME.test(v)
              ? null
              : "Use letters, spaces and . ' - only";
      if (message) ctx.addIssue({ code: 'custom', message });
    }),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a 10-digit mobile number starting 6-9'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email')
    .refine((v) => v.length <= 191, 'Enter a valid email'),
  // '' until a role card is picked. Owner is never offered (owner change goes through support).
  role: z.string().refine((v) => v === 'manager' || v === 'packer', 'Pick a role')
});

export type VendorStaffFormValues = z.input<typeof vendorStaffSchema>;

/** Form values -> /vendor/v1/access/staff body (+91 number, empty email = null). */
export function toStaffPayload(values: VendorStaffFormValues) {
  const v = vendorStaffSchema.parse(values);
  return {
    name: v.name,
    phone: `+91${v.phone}`,
    email: v.email === '' ? null : v.email,
    role: v.role as 'manager' | 'packer'
  };
}
