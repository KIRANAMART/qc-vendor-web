// What a photo of a product request may be (CAT-W4.2, same limits as qc-backend KAN-371). Checked in
// the browser before sending, in our route handler, and again by the backend, which opens the file.
import { formatBytes } from '@/lib/registration/files';

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MIN_PHOTO_PIXELS = 800;
export const MAX_PHOTOS = 6;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const isPhotoType = (type: string): boolean =>
  (PHOTO_TYPES as readonly string[]).includes(type);

export const photoTooLargeText = (bytes: number) =>
  `This photo is ${formatBytes(bytes)}. The limit is 10 MB.`;
