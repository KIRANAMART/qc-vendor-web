import { formatDay, indiaDay } from '@/lib/format';
import type { Licence, OwnProfile } from '../types';

export interface LicenceWarning {
  name: string;
  ended: boolean;
  /** "Your FSSAI licence ends in 24 days, on 15 Jan 2027." */
  title: string;
  text: string;
}

const DAY_MS = 86_400_000;

export const daysLeft = (day: string, today = indiaDay()) =>
  Math.round((Date.parse(day) - Date.parse(today)) / DAY_MS);

const inDays = (days: number) =>
  days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;

/** "Ends 15 Jan 2027, in 24 days" */
export function licenceEnd({ status, valid_until }: Licence, today?: string): string {
  const date = formatDay(valid_until);
  if (status === 'ended') return `Ended ${date}`;
  return status === 'ending'
    ? `Ends ${date}, ${inDays(daysLeft(valid_until, today))}`
    : `Ends ${date}`;
}

/** Licences the shop needs that end within 30 days or have ended. The backend decides which. */
export function licenceWarnings(profile: OwnProfile, today?: string): LicenceWarning[] {
  const licences = [
    { name: 'FSSAI licence', sells: 'food', licence: profile.fssai_licence },
    { name: 'drug licence', sells: 'medicines', licence: profile.drug_licence }
  ];
  return licences.flatMap(({ name, sells, licence }) => {
    if (licence?.status !== 'ending' && licence?.status !== 'ended') return [];
    const date = formatDay(licence.valid_until);
    if (licence.status === 'ended') {
      return {
        name,
        ended: true,
        title: `Your ${name} ended on ${date}.`,
        text: `You need a valid licence to sell ${sells}, and we may pause your store until we have the new one.`
      };
    }
    const days = daysLeft(licence.valid_until, today);
    return {
      name,
      ended: false,
      title:
        days <= 1
          ? `Your ${name} ends ${inDays(days)}.`
          : `Your ${name} ends ${inDays(days)}, on ${date}.`,
      text: 'Renew it and send us the new one before that day.'
    };
  });
}
