// Dates and numbers of the registration screens, in India time.
const TZ = 'Asia/Kolkata';

/** "10:42" */
export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });

/** "20 Dec 2026, 11:20" */
export const formatDateTime = (iso: string) => {
  const day = new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TZ
  });
  return `${day}, ${formatTime(iso)}`;
};

/** "2028-06-30" -> "30 Jun 2028" */
export const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });

/** "20 Dec 2026" */
export const formatDate = (iso: string) => formatDateTime(iso).split(',')[0];

/** "20 Dec" */
export const formatDayMonth = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: TZ });

/** Today in India plus some days, as yyyy-mm-dd. */
export const indiaDay = (plusDays = 0, now = new Date()) =>
  new Date(now.getTime() + plusDays * 86_400_000).toLocaleDateString('en-CA', { timeZone: TZ });

/** "+919800000101" -> "+91 98000 00101" */
export const formatPhone = (phone: string) => phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

export const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] ?? '';
