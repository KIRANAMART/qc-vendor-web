import { ITEMS, type DetailValues } from '../config/details';
import { documentOf } from '../config/documents';
import type { ApplicationFile, ChangeItem, OwnApplication, RequestedChange } from '../types';
import { sameDetail } from './details';

export interface OpenChange {
  item: ChangeItem;
  /** What staff wrote. Without it: a file that is needed now because of another change. */
  asked: RequestedChange | null;
}

/** The cards of "Changes requested": what staff asked for, then files that became necessary. */
export function openChanges(application: OwnApplication): OpenChange[] {
  const { requested_changes, required_files, open_items } = application;
  const needed = (item: ChangeItem) => {
    const type = documentOf(item);
    return type === null || required_files.includes(type);
  };
  const asked = requested_changes
    .filter(({ item }) => needed(item))
    .map((change): OpenChange => ({ item: change.item, asked: change }));
  const extra = open_items
    .filter((item) => needed(item) && !asked.some((change) => change.item === item))
    .map((item): OpenChange => ({ item, asked: null }));
  return [...asked, ...extra];
}

/** Sent after staff asked for changes. */
export function isNewFile(application: OwnApplication, file: ApplicationFile): boolean {
  const asked = application.history.find((event) => event.status === 'changes_requested');
  return !asked || Date.parse(file.uploaded_at) > Date.parse(asked.happened_at);
}

/** Ready = its file is replaced or one of its details is changed (typed just now, or saved before). */
export function isReady(
  application: OwnApplication,
  { item, asked }: OpenChange,
  saved: DetailValues,
  typed: DetailValues
): boolean {
  const type = documentOf(item);
  const file = application.files.find((f) => f.type === type);
  if (type && !file) return false;
  if (!asked || asked.fixed) return true;
  if (file && isNewFile(application, file)) return true;
  return ITEMS[item].details.some((name) => !sameDetail(name, saved, typed));
}
