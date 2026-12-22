import { z } from 'zod';

/** "98000 00101" or "+91 98000 00101" -> "+919800000101" */
export const mobileSchema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, '').replace(/^\+?91(?=\d{10}$)/, ''))
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a 10-digit mobile number starting 6-9')
    .transform((v) => `+91${v}`)
});
