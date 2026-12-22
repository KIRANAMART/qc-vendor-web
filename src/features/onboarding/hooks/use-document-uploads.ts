'use client';

import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { useUploadDocument } from '../api/use-upload-document';
import { checkFile } from '../lib/files';
import type { DocumentType } from '../types';

export type UploadState =
  | { kind: 'sending'; name: string; sent: number; total: number }
  /** `file` is set when the same file can be sent again. */
  | { kind: 'problem'; name: string; note: string; message: string; file: File | null };

export interface DocumentUploads {
  states: Partial<Record<DocumentType, UploadState>>;
  busy: boolean;
  send: (type: DocumentType, file: File) => void;
  cancel: (type: DocumentType) => void;
  /** Removes the message; a file saved earlier shows again. */
  dismiss: (type: DocumentType) => void;
}

const percent = (sent: number, total: number) => Math.min(100, Math.round((sent / total) * 100));

/** The uploads that run on one page. Every file goes on its own; an error stays on that file. */
export function useDocumentUploads(): DocumentUploads {
  const upload = useUploadDocument();
  const [states, setStates] = useState<DocumentUploads['states']>({});
  const running = useRef(new Map<DocumentType, AbortController>());

  useEffect(() => {
    const all = running.current;
    return () => all.forEach((controller) => controller.abort());
  }, []);

  const set = (type: DocumentType, state: UploadState | undefined) =>
    setStates((old) => ({ ...old, [type]: state }));

  async function send(type: DocumentType, file: File) {
    running.current.get(type)?.abort();
    const refused = checkFile(file);
    if (refused) return set(type, { kind: 'problem', name: file.name, ...refused, file: null });

    const controller = new AbortController();
    running.current.set(type, controller);
    let sent = 0;
    const show = () => set(type, { kind: 'sending', name: file.name, sent, total: file.size });
    show();
    try {
      await upload.mutateAsync({
        type,
        file,
        signal: controller.signal,
        onProgress: (bytes) => {
          if (controller.signal.aborted) return;
          sent = Math.min(bytes, file.size);
          show();
        }
      });
      if (running.current.get(type) === controller) set(type, undefined);
    } catch (error) {
      // Cancelled, or another file took its place.
      if (controller.signal.aborted) return;
      set(type, {
        kind: 'problem',
        name: file.name,
        ...explain(error, percent(sent, file.size)),
        file: canRepeat(error) ? file : null
      });
    } finally {
      if (running.current.get(type) === controller) running.current.delete(type);
    }
  }

  return {
    states,
    busy: Object.values(states).some((state) => state?.kind === 'sending'),
    send: (type, file) => void send(type, file),
    cancel: (type) => {
      running.current.get(type)?.abort();
      set(type, undefined);
    },
    dismiss: (type) => set(type, undefined)
  };
}

/** The connection broke, the link ended or the server is down: the same file may work now. */
const canRepeat = (error: unknown) =>
  !(error instanceof ApiError) ||
  error.isRetryable ||
  error.status === 429 ||
  error.code === 'DOCUMENT_NOT_UPLOADED';

function explain(error: unknown, done: number): { note: string; message: string } {
  if (error instanceof ApiError && error.status === 429) {
    const minutes = Math.max(1, Math.ceil((error.retryAfter ?? 60) / 60));
    return { note: 'Not sent', message: `Too many uploads. Try again in ${minutes} min.` };
  }
  // Our side: the storage refused or was not reachable (send-document.ts), not the vendor's internet.
  if (error instanceof ApiError && error.code === 'UPLOAD_FAILED') {
    return { note: 'Not saved', message: error.message };
  }
  if (canRepeat(error)) {
    return {
      note: `Stopped at ${done}%`,
      message: 'The upload stopped. Check your internet and try again.'
    };
  }
  const { fieldErrors, message } = error as ApiError;
  return { note: 'Not accepted', message: Object.values(fieldErrors)[0]?.[0] ?? message };
}
