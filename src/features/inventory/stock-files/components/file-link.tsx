import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import type { StockFile } from '../../types';
import { stockFilePath } from '../../shared/lib/paths';
import { canGoOn } from '../lib/file-state';

/** "Continue" when somebody has to decide something. */
export function FileLink({ file }: { file: StockFile }) {
  const label = file.status === 'checked' || canGoOn(file) ? 'Continue' : 'Open';
  return (
    <Link
      href={stockFilePath(file.number)}
      aria-label={`${label}: ${file.file_name}, ${file.number}`}
      className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
    >
      {label}
    </Link>
  );
}
