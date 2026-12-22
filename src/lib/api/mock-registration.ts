// In-memory /vendor/v1/partners registration API for AUTH_MODE=mock (KAN-320): same paths, answers
// and problem+json codes as qc-backend KAN-316 (docs/vendor-registration.md), so the screens work
// locally and in Playwright without the backend. Data: mock-registration-store.ts.
import type { components } from '@kiranamart/api-vendor';
import {
  detailsOf,
  itemsOfStep,
  ITEMS,
  type DetailName
} from '@/features/onboarding/config/details';
import { documentOf } from '@/features/onboarding/config/documents';
import { toDetailValues } from '@/features/onboarding/lib/details';
import { detailsSchema } from '@/features/onboarding/schemas/details';
import type {
  ChangeItem,
  DocumentType,
  MissingThing,
  OwnApplication,
  SaveStep
} from '@/features/onboarding/types';
import { mockState } from '@/lib/auth/adapters/mock-store';
import { MAX_FILE_BYTES, tooLargeText, type FileType } from '@/lib/registration/files';
import {
  MOCK_CITIES,
  MOCK_CODE,
  emptyApplication,
  mockRegistrationState,
  type MockApplication
} from './mock-registration-store';
import { problem } from './problem';

type Schemas = components['schemas'];

const RESEND_SECONDS = 30;
const MAX_WRONG = 5;
const LOCK_SECONDS = 15 * 60;
const STEPS: SaveStep[] = ['business', 'owner', 'documents', 'bank'];
const MOCK_URL = 'mock:';

export async function mockRegistration(
  req: Request,
  path: string[],
  token: string | undefined,
  requestId: string
): Promise<Response> {
  const fail = (status: number, code: string, detail: string, extra: Extra = {}) =>
    problem(status, code, detail, { requestId, ...extra });
  const ok = (data: unknown, status = 200) =>
    Response.json(
      { data },
      { status, headers: { 'X-Request-Id': requestId, 'Cache-Control': 'no-store' } }
    );
  const call = `${req.method} ${path.join('/')}`;
  const body = await readJson(req);
  const state = mockRegistrationState();

  if (call === 'GET stores/cities') return ok(MOCK_CITIES);
  if (call === 'POST partners/registration/otp/request') return requestCode(body, ok, fail);
  if (call === 'POST partners/registration/otp/verify') return verifyCode(body, ok, fail);

  const phone = token ? state.sessions.get(token) : undefined;
  const app = state.applications.findLast((a) => a.owner.owner_phone === phone);
  if (!token || !app) return fail(401, 'UNAUTHENTICATED', 'Unauthenticated.');
  if (call === 'POST partners/registration/logout') {
    state.sessions.delete(token);
    return new Response(null, { status: 204 });
  }
  if (call === 'GET partners/application') return ok(toResource(app));

  const [, , action, id, last] = path;
  if (call.startsWith('POST partners/application/documents/') && last === 'link') {
    if (!app.files.some((f) => f.id === id)) return fail(404, 'NOT_FOUND', 'Not found.');
    return ok({ url: `${MOCK_URL}${id}`, expires_at: secondsFromNow(300) });
  }
  if (call === 'POST partners/application/start-new') {
    if (app.status !== 'rejected')
      return fail(409, 'VENDOR_APPLICATION_NOT_REJECTED', 'The last one was not rejected.');
    const fresh: MockApplication = {
      ...emptyApplication(`app_${state.nextId++}`, app.owner.owner_phone, now()),
      business: { ...app.business },
      owner: { ...app.owner },
      documents: { ...app.documents },
      bank: { ...app.bank },
      accountNumber: app.accountNumber
    };
    state.applications.push(fresh);
    return ok(toResource(fresh), 201);
  }

  // Everything below changes the application.
  if (app.status === 'approved' || app.status === 'rejected')
    return fail(409, 'VENDOR_APPLICATION_ALREADY_DECIDED', 'This application is already decided.');
  if (app.status === 'submitted')
    return fail(409, 'VENDOR_APPLICATION_ALREADY_SUBMITTED', 'This application was sent already.');
  const locked = (item: ChangeItem) =>
    fail(409, 'VENDOR_APPLICATION_ITEM_LOCKED', "This can't be changed now.", {
      extensions: { item }
    });

  if (req.method === 'PATCH' && STEPS.includes(action as SaveStep) && !id) {
    const step = action as SaveStep;
    const next = withDetails(app, body);
    const changed = itemsOfStep(step).filter((item) =>
      ITEMS[item].details.some((name) => detail(app, name) !== detail(next, name))
    );
    const closed = changed.find((item) => !openItems(app).includes(item));
    if (closed) return locked(closed);
    if (
      body.bank_account_number &&
      body.bank_account_number !== body.bank_account_number_confirmation
    )
      return invalid(fail, { bank_account_number_confirmation: "The two numbers don't match." });
    if (body.complete === true) {
      const items = itemsOfStep(step).filter((item) => openItems(next).includes(item));
      const errors = problemsOf(next, items);
      if (Object.keys(errors).length > 0) return invalid(fail, errors);
    }
    Object.assign(app, next, { saved_at: now() });
    markFixed(app, changed);
    return ok(toResource(app));
  }

  if (call === 'POST partners/application/uploads') {
    const type = body.type as DocumentType;
    if (!requiredFiles(app).includes(type))
      return invalid(fail, { type: 'This file is not needed for what you sell.' });
    if (!openItems(app).includes(type)) return locked(type);
    const uploadId = `up_${state.nextId++}`;
    state.uploads.set(uploadId, { applicationId: app.id, type, name: String(body.file_name) });
    const link: Schemas['UploadLinkResource'] = {
      id: uploadId,
      method: 'PUT',
      url: `${MOCK_URL}${uploadId}`,
      headers: { 'Content-Type': String(body.content_type) },
      expires_at: secondsFromNow(300)
    };
    return ok(link, 201);
  }

  if (action === 'uploads' && last === 'complete' && req.method === 'POST') {
    const upload = state.uploads.get(id);
    const bytes = state.bytes.get(id);
    if (!upload || upload.applicationId !== app.id) return fail(404, 'NOT_FOUND', 'Not found.');
    if (!bytes?.byteLength)
      return fail(409, 'DOCUMENT_NOT_UPLOADED', 'The file did not arrive. Try again.');
    state.uploads.delete(id);
    state.bytes.delete(id);
    if (bytes.byteLength > MAX_FILE_BYTES)
      return fail(400, 'DOCUMENT_TOO_LARGE', tooLargeText(bytes.byteLength));
    const mime = realType(bytes);
    if (!mime)
      return fail(
        400,
        'DOCUMENT_TYPE_NOT_ALLOWED',
        'This is not a PDF, JPG or PNG file. Send one of those.'
      );
    if (mime === 'application/pdf' && latin1(bytes).includes('/Encrypt'))
      return fail(
        400,
        'DOCUMENT_LOCKED',
        "This PDF has a password, so we can't open it. Save it without one, or send a photo."
      );
    const file: Schemas['OwnApplicationDocumentResource'] = {
      id: `doc_${state.nextId++}`,
      type: upload.type,
      file_name: upload.name,
      mime_type: mime,
      size_bytes: bytes.byteLength,
      uploaded_at: now()
    };
    state.bytes.set(file.id, bytes);
    app.files = [...app.files.filter((f) => f.type !== upload.type), file];
    app.saved_at = now();
    markFixed(app, [upload.type]);
    return ok(file, 201);
  }

  if (call === 'POST partners/application/submit') {
    const required = requiredFiles(app);
    if (app.status === 'changes_requested') {
      const left = app.requested_changes
        .filter(({ item, fixed }) => !fixed && isNeeded(item, required))
        .map(({ item }) => item);
      if (left.length > 0)
        return fail(409, 'VENDOR_APPLICATION_NOT_ALL_FIXED', `${left.length} left to fix.`, {
          extensions: { items: left }
        });
    }
    const missing = openItems(app).flatMap((item): MissingThing[] =>
      Object.entries(problemsOf(app, [item])).map(([field, message]) => ({
        step: ITEMS[item].step,
        item,
        field,
        message
      }))
    );
    if (missing.length > 0)
      return fail(409, 'VENDOR_APPLICATION_INCOMPLETE', 'Something is missing.', {
        extensions: { missing }
      });
    if (app.status === 'draft' && !(body.details_confirmed && body.terms_accepted))
      return invalid(fail, {
        details_confirmed: 'Tick this to submit.',
        terms_accepted: 'Tick this to submit.'
      });
    app.status = 'submitted';
    app.submit_count += 1;
    app.submitted_at = now();
    app.number ??= `VA-${String(200 + state.nextId++).padStart(6, '0')}`;
    app.requested_changes = [];
    app.history.unshift({
      status: 'submitted',
      submit_count: app.submit_count,
      changes_count: 0,
      happened_at: app.submitted_at
    });
    return ok(toResource(app));
  }
  return fail(404, 'NOT_FOUND', 'Not found.');
}

export const isMockUrl = (url: string) => url.startsWith(MOCK_URL);

/** The signed PUT of the real storage. */
export function mockPutFile(url: string, file: Uint8Array<ArrayBuffer>): boolean {
  const id = url.slice(MOCK_URL.length);
  const state = mockRegistrationState();
  if (!state.uploads.has(id)) return false;
  state.bytes.set(id, file);
  return true;
}

/** The signed GET of the real storage. */
export function mockFileResponse(url: string): Response {
  const id = url.slice(MOCK_URL.length);
  const state = mockRegistrationState();
  const bytes = state.bytes.get(id);
  if (!bytes) return problem(404, 'NOT_FOUND', 'Not found.');
  return new Response(bytes, {
    headers: {
      'Content-Type': realType(bytes) ?? 'application/octet-stream',
      'Cache-Control': 'no-store'
    }
  });
}

// ---------- helpers

type Extra = Parameters<typeof problem>[3];
type Ok = (data: unknown, status?: number) => Response;
type Fail = (status: number, code: string, detail: string, extra?: Extra) => Response;
type Body = Record<string, unknown>;

const now = () => new Date().toISOString();
const secondsFromNow = (s: number) => new Date(Date.now() + s * 1000).toISOString();
const latin1 = (bytes: Uint8Array) => new TextDecoder('latin1').decode(bytes);

async function readJson(req: Request): Promise<Body> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === 'object' ? (body as Body) : {};
  } catch {
    return {};
  }
}

function invalid(fail: Fail, errors: Record<string, string>): Response {
  const list = Object.entries(errors).map(([field, message]) => ({ field, message }));
  return fail(400, 'VALIDATION_FAILED', list[0].message, { errors: list });
}

function requestCode(body: Body, ok: Ok, fail: Fail): Response {
  const phone = String(body.phone);
  if (!/^\+91[6-9]\d{9}$/.test(phone))
    return invalid(fail, { phone: 'Enter a valid 10-digit mobile number.' });
  const { codes } = mockRegistrationState();
  const old = codes.get(phone);
  if (old && old.lockedUntil > Date.now()) return lockedNumber(old.lockedUntil, fail);
  const wait = old ? Math.ceil((old.sentAt - Date.now()) / 1000) + RESEND_SECONDS : 0;
  if (wait > 0)
    return fail(429, 'OTP_RESEND_TOO_SOON', `Wait ${wait} seconds.`, { retryAfter: wait });
  codes.set(phone, { sentAt: Date.now(), wrong: old?.wrong ?? 0, lockedUntil: 0 });
  console.warn(`[mock] registration code for ${phone}: ${MOCK_CODE}`);
  const sent: Schemas['RegistrationCodeSentResource'] = {
    phone,
    expires_at: secondsFromNow(300),
    resend_available_at: secondsFromNow(RESEND_SECONDS),
    resends_left: 3
  };
  return ok(sent, 202);
}

const lockedNumber = (until: number, fail: Fail) =>
  fail(423, 'OTP_LOCKED', 'Too many wrong codes. Try again in 15 minutes.', {
    retryAfter: Math.ceil((until - Date.now()) / 1000)
  });

function verifyCode(body: Body, ok: Ok, fail: Fail): Response {
  const state = mockRegistrationState();
  const phone = String(body.phone);
  const code = state.codes.get(phone);
  if (code && code.lockedUntil > Date.now()) return lockedNumber(code.lockedUntil, fail);
  if (!code) return fail(400, 'OTP_EXPIRED', 'The code has expired. Ask for a new one.');
  if (body.code !== MOCK_CODE) {
    code.wrong += 1;
    if (code.wrong >= MAX_WRONG) {
      code.wrong = 0;
      code.lockedUntil = Date.now() + LOCK_SECONDS * 1000;
      return lockedNumber(code.lockedUntil, fail);
    }
    const left = MAX_WRONG - code.wrong;
    return fail(400, 'OTP_INVALID', `The code is incorrect. ${left} attempts left.`);
  }
  state.codes.delete(phone);
  if ([...mockState().users.values()].some((u) => u.phone === phone))
    return fail(409, 'VENDOR_LOGIN_EXISTS', 'This number already has a vendor login.');
  let app = state.applications.findLast((a) => a.owner.owner_phone === phone);
  const isNew = !app;
  if (!app) {
    app = emptyApplication(`app_${state.nextId++}`, phone, now());
    state.applications.push(app);
  }
  const token = `mock-applicant-${crypto.randomUUID()}`;
  state.sessions.set(token, phone);
  return ok({
    token_type: 'Bearer',
    access_token: token,
    expires_at: secondsFromNow(7 * 24 * 3600),
    is_new: isNew,
    application: toResource(app)
  });
}

function requiredFiles(app: MockApplication): DocumentType[] {
  const medicines = app.business.sells.includes('basic_medicines');
  const food = app.business.sells.some((group) => group !== 'basic_medicines');
  const all: DocumentType[] = [
    'gst_certificate',
    'pan_card',
    'fssai_licence',
    'bank_proof',
    'address_proof',
    'drug_licence'
  ];
  return all.filter((type) =>
    type === 'fssai_licence' ? food : type === 'drug_licence' ? medicines : true
  );
}

function isNeeded(item: ChangeItem, required: DocumentType[]): boolean {
  const type = documentOf(item);
  return type === null || required.includes(type);
}

function openItems(app: MockApplication): ChangeItem[] {
  const all = Object.keys(ITEMS) as ChangeItem[];
  if (app.status === 'draft') return all;
  if (app.status !== 'changes_requested') return [];
  const asked = app.requested_changes.map((change) => change.item);
  const missing = requiredFiles(app).filter((type) => !app.files.some((f) => f.type === type));
  return all.filter((item) => [...asked, ...missing].includes(item));
}

/** Field -> message, as the backend's ApplicationProblems. */
function problemsOf(app: MockApplication, items: ChangeItem[]): Record<string, string> {
  const required = requiredFiles(app);
  const needed = items.filter((item) => isNeeded(item, required));
  const errors: Record<string, string> = {};
  const result = detailsSchema(detailsOf(needed), {
    accountSaved: app.accountNumber !== null
  }).safeParse(toDetailValues(app));
  for (const issue of result.error?.issues ?? []) errors[String(issue.path[0])] ??= issue.message;
  for (const item of needed) {
    const type = documentOf(item);
    if (type && !app.files.some((f) => f.type === type)) errors[type] = 'Add this file.';
  }
  return errors;
}

function detail(app: MockApplication, name: DetailName): string {
  if (name === 'bank_account_number') return app.accountNumber ?? '';
  return String(toDetailValues(app)[name]);
}

function withDetails(app: MockApplication, body: Body): MockApplication {
  const pick = <T extends object>(old: T): T =>
    Object.fromEntries(
      Object.entries(old).map(([name, value]) => [name, name in body ? body[name] : value])
    ) as T;
  const business = pick(app.business);
  business.sells ??= [];
  business.city_name = MOCK_CITIES.find((c) => c.id === business.city_id)?.name ?? null;
  return {
    ...app,
    business,
    owner: { ...pick(app.owner), owner_phone: app.owner.owner_phone },
    documents: pick(app.documents),
    bank: pick(app.bank),
    accountNumber:
      'bank_account_number' in body
        ? (body.bank_account_number as string | null)
        : app.accountNumber
  };
}

function markFixed(app: MockApplication, items: ChangeItem[]): void {
  app.requested_changes = app.requested_changes.map((change) =>
    items.includes(change.item) ? { ...change, fixed: true } : change
  );
}

function toResource(app: MockApplication): OwnApplication {
  const { accountNumber, ...rest } = app;
  const required = requiredFiles(app);
  const complete = STEPS.filter(
    (step) => Object.keys(problemsOf(app, itemsOfStep(step))).length === 0
  );
  return {
    ...rest,
    bank: {
      ...app.bank,
      bank_account_number: accountNumber && `••••••••${accountNumber.slice(-4)}`
    },
    complete_steps: complete,
    next_step:
      app.status === 'draft' ? (STEPS.find((step) => !complete.includes(step)) ?? 'review') : null,
    open_items: openItems(app),
    required_files: required,
    files: app.files.filter((f) => required.includes(f.type))
  };
}

/** Looks at the first bytes, like the backend: the name and the browser's type prove nothing. */
function realType(bytes: Uint8Array): FileType | null {
  const startsWith = (...start: number[]) => start.every((byte, i) => bytes[i] === byte);
  if (startsWith(0x25, 0x50, 0x44, 0x46)) return 'application/pdf';
  if (startsWith(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (startsWith(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  return null;
}
