import { FileText } from 'lucide-react';

/** Icon, file name and one short note ("1.4 MB", "Word file"). */
export function FileName({ name, note }: { name: string; note: string }) {
  return (
    <div className='flex items-start gap-2'>
      <FileText aria-hidden='true' className='text-muted-foreground mt-0.5 size-5 shrink-0' />
      <span className='flex min-w-0 flex-col'>
        <span className='font-medium wrap-anywhere'>{name}</span>
        <span className='text-muted-foreground text-xs'>{note}</span>
      </span>
    </div>
  );
}
