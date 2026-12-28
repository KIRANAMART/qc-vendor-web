import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import type { StockFileRow } from '../../types';
import { lookAgainText, newTexts, oldText, rowName } from '../lib/row-text';

/** Old and new number side by side. */
export function ChangeRows({ rows, started = false }: { rows: StockFileRow[]; started?: boolean }) {
  return (
    <>
      <div className='hidden md:block'>
        <Table aria-label='Changes'>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>{started ? 'Before' : 'Now'}</TableHead>
              <TableHead>New</TableHead>
              <TableHead>Look again</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.line}>
                <TableHead scope='row' className='h-auto whitespace-normal'>
                  {rowName(row)}
                </TableHead>
                <TableCell className='text-muted-foreground tabular-nums'>{oldText(row)}</TableCell>
                <TableCell className='whitespace-normal'>
                  <NewValue row={row} />
                </TableCell>
                <TableCell className='whitespace-normal'>{lookAgainText(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label='Changes' className='flex flex-col gap-3 text-sm md:hidden'>
        {rows.map((row) => (
          <li key={row.line} className='flex flex-col gap-1 rounded-xl border p-3'>
            <strong className='wrap-anywhere'>{rowName(row)}</strong>
            <span className='flex gap-1.5'>
              <span className='text-muted-foreground'>
                {oldText(row)} <span aria-hidden='true'>→</span>
                <span className='sr-only'>to</span>
              </span>
              <NewValue row={row} />
            </span>
            {lookAgainText(row) && <span className='text-xs'>{lookAgainText(row)}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}

function NewValue({ row }: { row: StockFileRow }) {
  const { number, more } = newTexts(row);
  return (
    <span className='flex flex-col'>
      <strong className='tabular-nums'>{number ?? 'Stays'}</strong>
      {more.map((text) => (
        <span key={text} className='text-muted-foreground text-xs'>
          {text}
        </span>
      ))}
    </span>
  );
}
