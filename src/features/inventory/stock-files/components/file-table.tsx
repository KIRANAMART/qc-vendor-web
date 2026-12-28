import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatDateTime } from '@/lib/format';
import type { StockFile } from '../../types';
import { fileResult } from '../lib/file-state';
import { FileBadge } from './file-badge';
import { FileLink } from './file-link';

/** From 768 px up. */
export function FileTable({ files }: { files: StockFile[] }) {
  return (
    <Table aria-label='Stock files'>
      <TableHeader>
        <TableRow>
          <TableHead>File</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Result</TableHead>
          <TableHead>By</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {files.map((file) => (
          <TableRow key={file.id}>
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <span className='flex flex-col'>
                <span className='font-semibold wrap-anywhere'>{file.file_name}</span>
                <span className='text-muted-foreground text-xs font-normal'>
                  {file.location.name}, {formatDateTime(file.created_at)}
                </span>
              </span>
            </TableHead>
            <TableCell>
              <FileBadge file={file} />
            </TableCell>
            <TableCell className='whitespace-normal'>{fileResult(file)}</TableCell>
            <TableCell>{file.created_by_name}</TableCell>
            <TableCell className='text-right'>
              <FileLink file={file} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
