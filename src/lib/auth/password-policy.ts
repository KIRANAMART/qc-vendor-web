// Vendor password rules, same as staff (KAN-163): 10+ characters, upper + lower case, a number.
// "Not one of the last 3" is checked by the backend only.

export const PASSWORD_RULES = [
  { id: 'length', label: '10+ characters', test: (p: string) => p.length >= 10 },
  {
    id: 'case',
    label: 'Upper + lower case',
    test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p)
  },
  { id: 'number', label: 'A number', test: (p: string) => /\d/.test(p) }
] as const;

export const PASSWORD_HINT =
  'At least 10 characters with upper and lower case letters and a number.';

/** The first rule a new password breaks, as a message, or null. */
export function newPasswordProblem(password: string): string | null {
  if (password.length > 255) return 'Use at most 255 characters.';
  return PASSWORD_RULES.every((r) => r.test(password)) ? null : PASSWORD_HINT;
}
