'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { DetailList } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { plural } from '@/features/listings/shared/lib/names';
import { failureText } from '@/lib/api/failure-text';
import { formatDateTime } from '@/lib/format';
import type { StockFile } from '../../types';
import { useOpenStockFile } from '../api/use-open-stock-file';

export function FileInfo({ file }: { file: StockFile }) {
  const open = useOpenStockFile(file.id);
  return (
    <TitledCard title='File'>
      <div className='flex flex-col items-start gap-3 text-sm'>
        <DetailList
          rows={[
            ['File', `${file.file_name}, ${plural(file.rows, 'row')}`],
            ['Number', file.number],
            ['Location', file.location.name],
            ['By', file.created_by_name],
            ['Uploaded', formatDateTime(file.created_at)]
          ]}
        />
        {file.has_file && (
          <Button
            variant='link'
            className='px-0'
            loading={open.isPending}
            onClick={() =>
              open.mutate('original', {
                onError: (error) => toast.error(failureText('open the file', error))
              })
            }
          >
            Download the original file
          </Button>
        )}
      </div>
    </TitledCard>
  );
}
