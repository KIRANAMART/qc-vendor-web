'use client';

import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import type { PhotoKind } from '../../types';
import { sendPhoto } from '../api/send-photo';
import { photoProblem } from '../lib/photo-file';
import type { FormPhoto } from '../lib/values';

export interface PhotoUpload {
  key: number;
  kind: PhotoKind;
  percent: number;
  /** Set when it did not work. `file` is kept when the same file may work now. */
  problem?: string;
  file?: File;
}

const canRepeat = (error: unknown) =>
  !(error instanceof ApiError) ||
  error.isRetryable ||
  error.status === 429 ||
  error.code === 'IMAGE_NOT_UPLOADED';

function explain(error: unknown): string {
  if (!(error instanceof ApiError) || error.status === 0) {
    return 'The upload stopped. Check your internet and try again';
  }
  if (error.status === 429) return 'Too many photos. Try again in a few minutes';
  return Object.values(error.fieldErrors)[0]?.[0] ?? error.message;
}

let nextKey = 1;

/** Photos go up as soon as they are picked, each on its own; an error stays on that photo. */
export function usePhotoUploads(onDone: (photo: FormPhoto) => void) {
  const [uploads, setUploads] = useState<PhotoUpload[]>([]);
  /** By photo id. Shown instead of the link of the server, which ends after a few minutes. */
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const running = useRef(new Map<number, AbortController>());
  const objectUrls = useRef<string[]>([]);

  useEffect(() => {
    const [all, urls] = [running.current, objectUrls.current];
    return () => {
      all.forEach((controller) => controller.abort());
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const drop = (key: number) => {
    running.current.get(key)?.abort();
    running.current.delete(key);
    setUploads((old) => old.filter((upload) => upload.key !== key));
  };
  const change = (key: number, changes: Partial<PhotoUpload>) =>
    setUploads((old) => old.map((u) => (u.key === key ? { ...u, ...changes } : u)));

  async function send(kind: PhotoKind, file: File) {
    // Front and back have one place each; "other" photos stand side by side.
    if (kind !== 'other') uploads.filter((u) => u.kind === kind).forEach((u) => drop(u.key));
    const key = nextKey++;
    const controller = new AbortController();
    running.current.set(key, controller);
    setUploads((old) => [...old, { key, kind, percent: 0 }]);

    const problem = await photoProblem(file);
    if (controller.signal.aborted) return;
    if (problem) {
      running.current.delete(key);
      change(key, { problem });
      return;
    }
    try {
      const { id, file_name, url } = await sendPhoto({
        file,
        signal: controller.signal,
        onProgress: (sent) =>
          change(key, { percent: Math.min(100, Math.round((sent / file.size) * 100)) })
      });
      if (controller.signal.aborted) return;
      drop(key);
      const preview = URL.createObjectURL(file);
      objectUrls.current.push(preview);
      setPreviews((old) => ({ ...old, [id]: preview }));
      onDone({ id, from: 'upload', kind, file_name, url });
    } catch (error) {
      if (controller.signal.aborted) return;
      running.current.delete(key);
      change(key, { problem: explain(error), ...(canRepeat(error) && { file }) });
    }
  }

  return {
    uploads,
    previews,
    busy: uploads.some(({ problem }) => problem === undefined),
    send: (kind: PhotoKind, file: File) => void send(kind, file),
    drop
  };
}

export type PhotoUploads = ReturnType<typeof usePhotoUploads>;
