/**
 * Renews the 15 min token without leaving the page. For calls outside TanStack Query, like uploads
 * (the others go through session-expired.ts). False = not renewed, the caller shows its own error.
 */
export async function renewSession(): Promise<boolean> {
  try {
    const answer = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    return answer.ok;
  } catch {
    return false;
  }
}
