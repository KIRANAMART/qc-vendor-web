// An unfinished form, kept in this browser only (KAN-377). Cleared after sending and on sign out,
// so the next person on a shared computer doesn't find it.
const PREFIX = 'qc-vendor-draft:';
const DAY_MS = 86_400_000;

export interface Draft<Values> {
  /** ISO time of the last change. */
  savedAt: string;
  values: Values;
}

export function readDraft<Values>(name: string, maxDays: number): Draft<Values> | null {
  try {
    const draft = JSON.parse(localStorage.getItem(PREFIX + name) ?? 'null') as Draft<Values> | null;
    if (!draft?.values) return null;
    if (Date.now() - Date.parse(draft.savedAt) < maxDays * DAY_MS) return draft;
    removeDraft(name);
  } catch {
    // Storage is off, or somebody changed it by hand: start with an empty form.
  }
  return null;
}

export function writeDraft(name: string, values: unknown): void {
  try {
    const draft = { savedAt: new Date().toISOString(), values };
    localStorage.setItem(PREFIX + name, JSON.stringify(draft));
  } catch {
    // Storage is off or full: the form still works, it is just not kept.
  }
}

export function removeDraft(name: string): void {
  try {
    localStorage.removeItem(PREFIX + name);
  } catch {
    // Nothing was kept.
  }
}

export function clearDrafts(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    // Nothing was kept.
  }
}
