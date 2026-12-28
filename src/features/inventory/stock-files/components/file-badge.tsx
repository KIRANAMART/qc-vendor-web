import { Badge } from '@kiranamart/ui-web';
import type { StockFile } from '../../types';
import { fileStatus } from '../lib/file-state';

export function FileBadge({ file }: { file: StockFile }) {
  const { label, tone } = fileStatus(file);
  return <Badge variant={tone}>{label}</Badge>;
}
