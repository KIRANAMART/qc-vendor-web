import {
  MAX_PHOTO_BYTES,
  MIN_PHOTO_PIXELS,
  isPhotoType,
  photoTooLargeText
} from '@/lib/catalog/photos';

/** Checked before sending, so nobody waits for an upload that is refused. Null = fine. */
export async function photoProblem(file: File): Promise<string | null> {
  if (!isPhotoType(file.type)) return 'Use a JPG, PNG or WebP photo';
  if (file.size > MAX_PHOTO_BYTES) return photoTooLargeText(file.size);
  // Old browsers: the server looks inside anyway.
  if (typeof createImageBitmap !== 'function') return null;
  try {
    const { width, height } = await createImageBitmap(file);
    const smallest = Math.min(width, height);
    return smallest < MIN_PHOTO_PIXELS
      ? `Too small, ${smallest} px. Needs ${MIN_PHOTO_PIXELS} px`
      : null;
  } catch {
    return "This photo can't be opened. Try another one";
  }
}
