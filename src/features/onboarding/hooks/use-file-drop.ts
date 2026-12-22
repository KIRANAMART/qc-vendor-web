'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';

/** Dropping a file on an element. A file dropped next to it must not open in place of the page. */
export function useFileDrop<T extends HTMLElement>(disabled: boolean, onDrop: (f: File) => void) {
  const ref = useRef<T>(null);
  const [dragging, setDragging] = useState(false);

  const drop = useEffectEvent((e: DragEvent) => {
    setDragging(false);
    const file = e.dataTransfer?.files[0];
    if (file && !disabled) onDrop(file);
  });
  const over = useEffectEvent(() => setDragging(!disabled));

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const controller = new AbortController();
    const { signal } = controller;
    const leave = (e: DragEvent) => {
      if (!element.contains(e.relatedTarget as Node | null)) setDragging(false);
    };
    element.addEventListener('dragover', () => over(), { signal });
    element.addEventListener('dragleave', leave, { signal });
    element.addEventListener('drop', (e) => drop(e), { signal });
    for (const type of ['dragover', 'drop'] as const) {
      window.addEventListener(type, (e) => e.preventDefault(), { signal });
    }
    return () => controller.abort();
  }, []);

  return { ref, dragging };
}
