import { z } from 'zod';

export const IDENTIFIER_ERROR = 'Enter a 10-digit mobile number or a valid email';

/**
 * Mobile or email (IAM-W6.1): trimmed; "98450 12101", "+91 98450 12101" -> "9845012101";
 * email lower-cased. The backend takes 10 digits or the email (KAN-163 LoginRequest).
 */
export function normaliseIdentifier(raw: string): string {
  const value = raw.trim();
  const digits = value.replace(/[\s-]/g, '').replace(/^\+?91(?=\d{10}$)/, '');
  if (/^\d{10}$/.test(digits)) return digits;
  return value.toLowerCase();
}

const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const identifierSchema = z
  .string()
  .trim()
  .min(1, IDENTIFIER_ERROR)
  .max(191, IDENTIFIER_ERROR)
  .transform(normaliseIdentifier)
  .refine((v) => MOBILE.test(v) || EMAIL.test(v), IDENTIFIER_ERROR);

/** "9845012101" -> "98XXXXX101", email -> "ra***@sharmakirana.in" (for "Check your phone"). */
export function maskIdentifier(identifier: string): string {
  if (/^\d{10}$/.test(identifier)) return `${identifier.slice(0, 2)}XXXXX${identifier.slice(7)}`;
  const [local, domain] = identifier.split('@');
  return domain ? `${local.slice(0, 2)}***@${domain}` : identifier;
}
