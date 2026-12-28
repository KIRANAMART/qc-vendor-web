import { plural } from '@/features/listings/shared/lib/names';
import { formatDateTime } from '@/lib/format';
import type { StockFile } from '../../types';

/** Shelves change fast. The backend refuses an older check, too. */
const CHECK_MS = 3_600_000;

const NO_COUNTS: NonNullable<StockFile['counts']> = {
  change: 0,
  up: 0,
  down: 0,
  first: 0,
  sold_out: 0,
  sell_again: 0,
  levels: 0,
  unchanged: 0,
  left_out: 0,
  look_again: 0,
  out_after: 0,
  saved: 0
};

/** Zeros before the check is done. */
export const countsOf = ({ counts }: Pick<StockFile, 'counts'>) => counts ?? NO_COUNTS;

/** A worker is busy with it, so the page asks again. */
export const isWorking = ({ status }: Pick<StockFile, 'status'>) =>
  status === 'checking' || status === 'saving';

export const hasStarted = ({ started_at: startedAt }: Pick<StockFile, 'started_at'>) =>
  startedAt !== null;

export const isCheckTooOld = (
  { status, checked_at: checkedAt }: Pick<StockFile, 'status' | 'checked_at'>,
  now = Date.now()
) => status === 'checked' && checkedAt !== null && now - Date.parse(checkedAt) > CHECK_MS;

/** It broke off while it was saved: the rest can still be saved. */
export const canGoOn = (file: StockFile) =>
  file.status === 'failed' && hasStarted(file) && countsOf(file).change > 0;

/** 4 = all three steps are done. */
export function currentStep(file: Pick<StockFile, 'status' | 'started_at'>): 2 | 3 | 4 {
  if (file.status === 'saved') return 4;
  return hasStarted(file) ? 3 : 2;
}

type Tone = 'info' | 'success' | 'warning' | 'destructive' | 'outline';

export function fileStatus(file: StockFile): { label: string; tone: Tone } {
  switch (file.status) {
    case 'uploading':
      return { label: 'Uploading', tone: 'info' };
    case 'checking':
      return { label: 'Checking', tone: 'info' };
    case 'checked':
      return { label: 'Waiting for you', tone: 'warning' };
    case 'saving':
      return { label: 'Saving', tone: 'info' };
    case 'saved':
      return countsOf(file).left_out > 0
        ? { label: 'Saved, some left out', tone: 'warning' }
        : { label: 'Saved', tone: 'success' };
    case 'cancelled':
      return { label: 'Cancelled', tone: 'outline' };
    case 'failed':
      return { label: hasStarted(file) ? 'Broke off' : 'Failed', tone: 'destructive' };
  }
}

export const changesCount = (count: number) => plural(count, 'change');

/** One line of the list. */
export function fileResult(file: StockFile): string {
  const { change, saved, left_out: left } = countsOf(file);
  const done = `${changesCount(saved)} saved`;
  switch (file.status) {
    case 'uploading':
      return 'The file did not arrive yet';
    case 'checking':
    case 'saving':
      return file.rows > 0 ? plural(file.rows, 'row') : 'Reading the file';
    case 'checked':
      return `${plural(file.rows, 'row')} checked, not saved yet`;
    case 'saved':
      return left > 0 ? `${done}, ${plural(left, 'row')} left out` : done;
    case 'cancelled':
      return 'Nothing was saved';
    case 'failed':
      return hasStarted(file)
        ? `${done}, ${change} not`
        : (file.problem ?? "The file couldn't be checked");
  }
}

export interface FileMessage {
  tone: 'error' | 'warning' | 'info' | 'success';
  title: string;
  text?: string;
}

const are = (count: number) => (count === 1 ? 'is' : 'are');

/** The box on top: what happened and what it means. Null when the numbers below say it all. */
export function fileMessage(file: StockFile, now = Date.now()): FileMessage | null {
  const { change, saved, left_out: left, unchanged } = countsOf(file);
  switch (file.status) {
    case 'checking':
    case 'saving':
      return null;
    case 'uploading':
      return {
        tone: 'warning',
        title: 'The file did not arrive.',
        text: 'The upload was broken off. Choose the file again.'
      };
    case 'checked':
      if (isCheckTooOld(file, now)) {
        return {
          tone: 'warning',
          title: 'This check is more than an hour old.',
          text: 'Your stock may have changed. Check the file again before you save.'
        };
      }
      if (change > 0) return null;
      return left > 0
        ? {
            tone: 'error',
            title: 'Nothing can be saved.',
            text:
              unchanged > 0
                ? `${plural(left, 'row has', 'rows have')} a problem, the others change nothing. Correct the file and choose it again.`
                : `All ${plural(file.rows, 'row')} have a problem. Correct the file and choose it again.`
          }
        : {
            tone: 'info',
            title: 'Nothing changes.',
            text: 'The file has the same numbers as your stock.'
          };
    case 'saved': {
      const when = file.finished_at ? `, ${formatDateTime(file.finished_at)}` : '';
      return left > 0
        ? {
            tone: 'warning',
            title: `${changesCount(saved)} ${are(saved)} saved, ${plural(left, 'row was', 'rows were')} left out.`,
            text: 'Their old numbers still count.'
          }
        : {
            tone: 'success',
            title: `${saved === 1 ? '1 change is' : `All ${saved} changes are`} saved${when}.`,
            text: 'Customers see them now.'
          };
    }
    case 'cancelled':
      return { tone: 'info', title: 'This file was cancelled.', text: 'Nothing was saved.' };
    case 'failed':
      return hasStarted(file)
        ? {
            tone: 'error',
            title: 'Saving broke off because of a problem on our side.',
            text: `${changesCount(saved)} ${are(saved)} saved, ${change} ${are(change)} not.`
          }
        : {
            tone: 'error',
            title: "The file couldn't be checked.",
            text: file.problem ?? 'Try again, or choose another file.'
          };
  }
}
