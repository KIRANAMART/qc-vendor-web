import { formatDateTime } from '@/lib/format';
import type { StockFile } from '../../types';
import { fileResult } from '../lib/file-state';
import { FileBadge } from './file-badge';
import { FileLink } from './file-link';

/** On a phone. */
export function FileCards({ files }: { files: StockFile[] }) {
  return (
    <ul aria-label='Stock files' className='flex flex-col gap-3 text-sm'>
      {files.map((file) => (
        <li key={file.id} className='flex flex-col items-start gap-1.5 rounded-xl border p-3'>
          <strong className='wrap-anywhere'>{file.file_name}</strong>
          <span className='text-muted-foreground text-xs'>{file.location.name}</span>
          <FileBadge file={file} />
          <span>{fileResult(file)}</span>
          <span className='text-muted-foreground text-xs'>
            {file.created_by_name}, {formatDateTime(file.created_at)}
          </span>
          <FileLink file={file} />
        </li>
      ))}
    </ul>
  );
}
