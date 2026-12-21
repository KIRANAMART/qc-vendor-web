import { z } from 'zod';
import { identifierSchema } from './identifier';

/** Sign in form and /api/auth/login body (IAM-W6.1). No password rules at login. */
export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password').max(255),
  remember: z.boolean()
});
export type LoginInput = z.input<typeof loginSchema>;
