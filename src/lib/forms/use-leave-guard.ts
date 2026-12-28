'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * Asks before typed changes are lost: on Cancel (call `ask`), on a link of the portal and on the
 * browser's Back button. Closing the tab shows the browser's own question.
 */
export function useLeaveGuard(
  dirty: boolean,
  backTo: string,
  /** Links that lose nothing, e.g. a tab of the same page. Keep it outside the component. */
  isSafe?: (target: URL) => boolean
) {
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);
  const marked = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    // One extra history entry for this page: Back lands on it instead of leaving at once.
    const mark = () => window.history.pushState(window.history.state, '', window.location.href);
    if (!marked.current) mark();
    marked.current = true;

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]');
      if (!link || link.target === '_blank' || link.origin !== window.location.origin) return;
      if (isSafe?.(new URL(link.href))) return;
      // Next's <Link> leaves a prevented click alone, its onClick (close the menu) still runs.
      event.preventDefault();
      setTarget(link.pathname + link.search);
    };
    const onBack = () => {
      mark();
      setTarget(backTo);
    };
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onBack);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onBack);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [dirty, backTo, isSafe]);

  return {
    /** Leave now, or ask first when something was typed. */
    ask: () => (dirty ? setTarget(backTo) : router.push(backTo)),
    asking: target !== null,
    stay: () => setTarget(null),
    leave: () => target !== null && router.push(target)
  };
}
