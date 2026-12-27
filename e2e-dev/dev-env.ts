// Helpers for the dev end-to-end tests: vendor login + staff (KAN-175) and registration (KAN-324). The staff
// test makes its own two test stores with the backend's artisan command, so no accounts or passwords are
// needed. Codes and links are read from the backend logs (SMS_DRIVER=log, MAIL_MAILER=log) with kubectl.
import { execSync } from 'node:child_process';

/** Vendor web under test (dev by default). */
export const DEV_BASE_URL = process.env.E2E_BASE_URL ?? 'https://vendor.130-210-93-66.sslip.io';
/** Backend behind Kong, for what customers see (KAN-325). */
export const API_URL = process.env.E2E_API_URL ?? 'https://api.130-210-93-66.sslip.io';

const DEFAULT_ARTISAN_CMD = 'kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan';
/** Links by SMS: written by the API pod right away. */
const DEFAULT_SMS_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000';
/** Emails are queued notifications: the worker pod sends (logs) them. */
const DEFAULT_MAIL_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000';

export type LinkPage = 'set-password' | 'reset-password';

/** A new 10 digit Indian mobile (6 + 9 random digits: easy to spot as test data). */
export function newTestMobile(): string {
  return `6${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
}

export function newTestEmail(tag: string): string {
  return `e2e-${tag}-${Date.now()}@kiranamart.test`;
}

/** Staff names allow letters only (no digits): the run time spelled in letters. */
export function newTestName(prefix: string): string {
  const letters = String(Date.now())
    .slice(-6)
    .replace(/\d/g, (d) => 'abcdefghij'[Number(d)]!);
  return `${prefix} ${letters[0]!.toUpperCase()}${letters.slice(1)}`;
}

/** A random ULID (vendor id of a test store; real ones come with vendor onboarding, VND). */
export function newUlid(): string {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let time = Date.now();
  let head = '';
  for (let i = 0; i < 10; i++) {
    head = alphabet[time % 32] + head;
    time = Math.floor(time / 32);
  }
  const tail = Array.from({ length: 16 }, () => alphabet[Math.floor(Math.random() * 32)]);
  return head + tail.join('');
}

/** The newest link of that kind sent by SMS to `mobile` (10 digits), or null. */
export function lastSmsLink(log: string, mobile: string, page: LinkPage): string | null {
  const links: string[] = [];
  for (const line of log.split('\n')) {
    if (!line.includes(`+91${mobile}`)) continue;
    // The log context is JSON, which writes "/" as "\/".
    const m = line
      .replaceAll('\\/', '/')
      .match(new RegExp(`https?://[^\\s"]+/${page}\\?token=[A-Za-z0-9]+`));
    if (m) links.push(m[0]);
  }
  return links.at(-1) ?? null;
}

/**
 * The log mailer writes emails in MIME "quoted-printable" form: long lines are cut with "=" + newline
 * and "=" itself becomes "=3D". Undo that so the link is in one piece.
 */
export function decodeQuotedPrintable(text: string): string {
  return text.replace(/=\r?\n/g, '').replace(/=3D/gi, '=');
}

/** Is this exact link in an email in the mail log? */
export function mailHasLink(log: string, link: string): boolean {
  return decodeQuotedPrintable(log).includes(link);
}

const run = (cmd: string) => execSync(cmd, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const smsLogCmd = () => process.env.E2E_SMS_LOG_CMD ?? DEFAULT_SMS_LOG_CMD;
const mailLogCmd = () => process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD;

async function poll<T>(what: string, read: () => T | null, timeoutMs: number): Promise<T> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const value = read();
    if (value !== null) return value;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`${what} not found in the backend log after ${timeoutMs / 1000} s.`);
}

/** Waits for a link SMS to `mobile` that is not `seen`. E2E_SMS_LOG_CMD replaces the kubectl command. */
export function waitForSmsLink(mobile: string, page: LinkPage, seen: string | null = null) {
  return poll(
    `${page} link for ${mobile} (${smsLogCmd()})`,
    () => {
      const link = lastSmsLink(run(smsLogCmd()), mobile, page);
      return link && link !== seen ? link : null;
    },
    30_000
  );
}

/** The newest 6-digit code sent by SMS to `mobile` (10 digits), or null. */
export function lastSmsCode(log: string, mobile: string): string | null {
  const codes: string[] = [];
  for (const line of log.split('\n')) {
    const message = line.split('"message":')[1];
    if (!message || !line.includes(`+91${mobile}`)) continue;
    // Not the digits of an application number (VA-000131).
    const code = /(?<![-\d])\d{6}\b/.exec(message)?.[0];
    if (code) codes.push(code);
  }
  return codes.at(-1) ?? null;
}

/** Waits for a code SMS to `mobile` that is not `seen` (KAN-324). */
export function waitForSmsCode(mobile: string, seen: string | null = null) {
  return poll(
    `Code for ${mobile} (${smsLogCmd()})`,
    () => {
      const code = lastSmsCode(run(smsLogCmd()), mobile);
      return code && code !== seen ? code : null;
    },
    30_000
  );
}

/** The newest SMS to `mobile` (10 digits) with this text, or null. */
export function lastSmsWith(log: string, mobile: string, text: RegExp): string | null {
  const found = log
    .split('\n')
    .filter((line) => line.includes(`+91${mobile}`) && line.includes('"message":'))
    .map((line) => line.split('"message":')[1]!);
  return found.findLast((message) => text.test(message)) ?? null;
}

/** Waits for an SMS to `mobile` with this text (KAN-383). */
export function waitForSms(mobile: string, text: RegExp) {
  return poll(
    `SMS to ${mobile} with ${text} (${smsLogCmd()})`,
    () => lastSmsWith(run(smsLogCmd()), mobile, text),
    60_000
  );
}

/** Runs one line of PHP on the backend, for test data that has no screen here. No single quotes in it. */
export function runTinker(php: string): string {
  return run(`${process.env.E2E_ARTISAN_CMD ?? DEFAULT_ARTISAN_CMD} tinker --execute='${php}'`);
}

/** Waits until the worker has mailed this link. E2E_MAIL_LOG_CMD replaces the kubectl command. */
export function waitForMailWithLink(link: string) {
  return poll(
    `Email with the reset link (${mailLogCmd()})`,
    () => (mailHasLink(run(mailLogCmd()), link) ? true : null),
    60_000
  );
}

export interface TestOwner {
  name: string;
  mobile: string;
  email: string;
  /** Set-password link of the owner's invite. */
  inviteLink: string;
}

/**
 * Creates a new store owner on the backend (identity:create-vendor-owner) and returns the invite link.
 * With kubectl exec the SMS is logged to the command's own output (stderr), not to the pod log; a local
 * backend writes it to its log file, so that is read next. E2E_ARTISAN_CMD replaces the kubectl command.
 * Without `vendorId` the store is only a login: no profile and no locations.
 */
export async function createTestOwner(
  tag: string,
  name: string,
  vendorId = newUlid()
): Promise<TestOwner> {
  const mobile = newTestMobile();
  const email = newTestEmail(tag);
  const artisan = process.env.E2E_ARTISAN_CMD ?? DEFAULT_ARTISAN_CMD;
  const output = run(
    `${artisan} identity:create-vendor-owner ${vendorId} "${name}" ${mobile} --email=${email} 2>&1`
  );
  const inviteLink =
    lastSmsLink(output, mobile, 'set-password') ?? (await waitForSmsLink(mobile, 'set-password'));
  return { name, mobile, email, inviteLink };
}
