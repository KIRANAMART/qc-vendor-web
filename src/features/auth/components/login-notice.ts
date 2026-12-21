// Banner for /login?reason=… or ?reset=… (session ended, password changed, signed out).
// Plain module (no 'use client'), so the login page builds it on the server.

export type Notice = { tone: 'error' | 'warning' | 'info' | 'success'; text: React.ReactNode };

export function noticeFor(params: { reason?: string; reset?: string }): Notice | null {
  if (params.reset === 'invite')
    return { tone: 'success', text: 'Password set. Sign in with your new password.' };
  if (params.reset)
    return { tone: 'success', text: 'Password changed. Sign in with your new password.' };
  if (params.reason === 'signed-out') return { tone: 'info', text: 'You are signed out.' };
  if (params.reason === 'expired')
    return { tone: 'info', text: 'Your session ended. Sign in again.' };
  if (params.reason === 'unavailable')
    return {
      tone: 'error',
      text: "Couldn't reach the server. Check your connection and sign in again."
    };
  return null;
}
