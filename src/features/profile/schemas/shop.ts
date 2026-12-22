import { z } from 'zod';
import type { OwnProfile } from '../types';

const EMAIL = 'Enter a full email, like name@example.com';
const digits = (text: string) => text.replace(/[\s-]/g, '');

/** The three things an owner can change (VND-W4). Same rules as the backend. */
export const shopSchema = z.object({
  shop_name: z.string().trim().min(2, 'Enter 2 to 60 letters').max(60, 'Enter 2 to 60 letters'),
  // Mobile or landline with area code.
  contact_phone: z
    .string()
    .refine((phone) => /^[1-9]\d{9}$/.test(digits(phone)), 'Enter a 10 digit number'),
  contact_email: z.string().trim().max(191, EMAIL).pipe(z.email(EMAIL))
});

export type ShopValues = z.input<typeof shopSchema>;

export const toShopValues = ({ shop }: OwnProfile): ShopValues => ({
  shop_name: shop.name,
  contact_phone: shop.phone.replace(/^\+91/, ''),
  contact_email: shop.email ?? ''
});

export const toShopPayload = (values: ShopValues) => ({
  shop_name: values.shop_name.trim(),
  contact_phone: `+91${digits(values.contact_phone)}`,
  contact_email: values.contact_email.trim()
});
