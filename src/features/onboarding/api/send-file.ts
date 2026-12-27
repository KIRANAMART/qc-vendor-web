import { postFile, type PostFileInput } from '@/lib/api/post-file';
import { fileTypeOf } from '../lib/files';
import type { ApplicationFile, DocumentType } from '../types';

export interface SendFileInput extends Pick<PostFileInput, 'file' | 'signal' | 'onProgress'> {
  type: DocumentType;
}

/** One KYC file, through our own route. */
export function sendFile({ type, file, ...rest }: SendFileInput): Promise<ApplicationFile> {
  const query = new URLSearchParams({ type, name: file.name.slice(-191) });
  return postFile<ApplicationFile>({
    ...rest,
    file,
    url: `/api/registration/files?${query}`,
    contentType: fileTypeOf(file) ?? 'application/octet-stream'
  });
}
