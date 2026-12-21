import { z } from 'zod';
import { newPasswordProblem } from '@/lib/auth/password-policy';

export const newPasswordSchema = z.string().superRefine((value, ctx) => {
  const problem = newPasswordProblem(value);
  if (problem) ctx.addIssue({ code: 'custom', message: problem });
});

/** Sent to /api/auth/password/reset (forgot-password link or invite link). */
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(255),
  password: newPasswordSchema
});

/** The form: new password + confirm. */
export const resetPasswordFormSchema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: 'Passwords do not match',
    path: ['confirm']
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
