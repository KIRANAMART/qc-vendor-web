import {
  formatBytes,
  isFileType,
  MAX_FILE_BYTES,
  tooLargeText,
  type FileType
} from '@/lib/registration/files';

const BY_EXTENSION: Record<string, FileType> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
};

const extension = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';

/** The type to send. Some browsers leave it empty, then the file name decides. */
export function fileTypeOf(file: File): FileType | null {
  if (isFileType(file.type)) return file.type;
  return file.type === '' ? (BY_EXTENSION[extension(file.name)] ?? null) : null;
}

export interface FileProblem {
  /** Next to the file name: "8.4 MB", "Word file". */
  note: string;
  message: string;
}

/** Checked before anything is sent; the server checks again and looks inside the file. */
export function checkFile(file: File): FileProblem | null {
  const ext = extension(file.name);
  if (!fileTypeOf(file)) {
    const kind = ['doc', 'docx'].includes(ext) ? 'Word' : ext.toUpperCase();
    return {
      note: kind ? `${kind} file` : 'Unknown type',
      message: `${kind ? `${kind} files don't` : "This file doesn't"} work here. Send a PDF, JPG or PNG.`
    };
  }
  if (file.size === 0) {
    return { note: 'Empty', message: 'This file is empty. Choose another one.' };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { note: formatBytes(file.size), message: tooLargeText(file.size) };
  }
  return null;
}
