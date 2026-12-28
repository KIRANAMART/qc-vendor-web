'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { failureText } from '@/lib/api/failure-text';
import type { StockFile } from '../../types';
import { useOpenStockFile } from '../api/use-open-stock-file';

/** The left-out rows as they were, with the reason. Corrected, it can be uploaded again. */
export function ErrorFileButton({ file }: { file: StockFile }) {
  const open = useOpenStockFile(file.id);
  if (!file.has_error_file) return null;
  return (
    <Button
      variant='outline'
      size='lg'
      loading={open.isPending}
      onClick={() =>
        open.mutate('errors', {
          onError: (error) => toast.error(failureText('open the error file', error))
        })
      }
    >
      Download error file
    </Button>
  );
}
