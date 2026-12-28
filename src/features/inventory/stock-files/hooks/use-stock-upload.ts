'use client';

import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import type { StockFile } from '../../types';
import { sendStockFile } from '../api/send-stock-file';

function explain(error: unknown): string {
  if (!(error instanceof ApiError) || error.status === 0) {
    return 'The upload stopped. Check your internet and try again.';
  }
  if (error.status === 429) return 'Too many files. Try again in a few minutes.';
  const id = error.requestId && error.isRetryable ? ` Request id ${error.requestId}.` : '';
  return `${Object.values(error.fieldErrors)[0]?.[0] ?? error.message}${id}`;
}

/** Sends one file with its real progress. Cancel, or leaving the page, stops it. */
export function useStockUpload(onSent: (file: StockFile) => void) {
  /** 0 to 100; null while nothing is sent. */
  const [percent, setPercent] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const send = async (file: File, locationId: string) => {
    const controller = new AbortController();
    running.current = controller;
    setProblem(null);
    setPercent(0);
    try {
      const sent = await sendStockFile({
        file,
        locationId,
        signal: controller.signal,
        onProgress: (bytes) =>
          setPercent(Math.min(100, Math.round((bytes / Math.max(1, file.size)) * 100)))
      });
      if (!controller.signal.aborted) onSent(sent);
    } catch (error) {
      if (!controller.signal.aborted) setProblem(explain(error));
    } finally {
      if (running.current === controller) setPercent(null);
    }
  };
  return {
    percent,
    problem,
    clearProblem: () => setProblem(null),
    send: (file: File, locationId: string) => void send(file, locationId),
    cancel: () => running.current?.abort()
  };
}
