import { z } from 'zod';

/** Deactivate dialog: a reason is required (shown in the audit log, KAN-163 3-255 chars). */
export const deactivateSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Write a short reason (at least 3 characters)')
    .max(255, 'Use at most 255 characters')
});
export type DeactivateInput = z.input<typeof deactivateSchema>;
