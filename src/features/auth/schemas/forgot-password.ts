import { z } from 'zod';
import { identifierSchema } from './identifier';

export const forgotPasswordSchema = z.object({ identifier: identifierSchema });
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
