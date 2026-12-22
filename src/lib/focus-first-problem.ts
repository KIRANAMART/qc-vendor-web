/** Moves to the first wrong field or missing file, after the messages are on the page. */
export function focusFirstProblem(container: HTMLElement | null): void {
  setTimeout(() => {
    const first = container?.querySelector<HTMLElement>(
      '[aria-invalid="true"], button[data-invalid], [data-file-error], [data-not-fixed]'
    );
    if (!first) return;
    const target = first.matches('input, button, textarea, [tabindex]')
      ? first
      : first.querySelector<HTMLElement>('input:not([hidden]), button');
    first.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  }, 0);
}
