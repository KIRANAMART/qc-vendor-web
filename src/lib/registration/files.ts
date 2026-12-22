// What a KYC file may be (VND-W3, same limits as the backend's DocumentInspector). Checked in the
// browser before sending, in our route handler, and again by the backend, which looks inside the file.

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type FileType = (typeof FILE_TYPES)[number];

export const isFileType = (type: string): type is FileType =>
  (FILE_TYPES as readonly string[]).includes(type);

/** 860160 -> "840 KB", 1468006 -> "1.4 MB". Rounded up, so a file over the limit never reads "5.0 MB". */
export function formatBytes(bytes: number): string {
  const kb = Math.max(1, Math.ceil(bytes / 1024));
  return kb < 1000 ? `${kb} KB` : `${(Math.ceil(bytes / 104_857.6) / 10).toFixed(1)} MB`;
}

export const tooLargeText = (bytes: number) =>
  `This file is ${formatBytes(bytes)}. The limit is 5 MB. Send a smaller scan or a photo.`;
