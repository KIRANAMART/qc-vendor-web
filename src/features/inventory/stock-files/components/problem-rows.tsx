import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import type { StockFileRow } from '../../types';
import { rowName } from '../lib/row-text';

/** Line, product and what is wrong with it. */
export function ProblemRows({ rows }: { rows: StockFileRow[] }) {
  return (
    <>
      <div className='hidden md:block'>
        <Table aria-label='Rows with a problem'>
          <TableHeader>
            <TableRow>
              <TableHead>Line</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Column</TableHead>
              <TableHead>In the file</TableHead>
              <TableHead>Problem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.line}>
                <TableCell className='tabular-nums'>{row.line}</TableCell>
                <TableHead scope='row' className='h-auto whitespace-normal'>
                  {row.product ?? 'Not found'}
                </TableHead>
                <TableCell>{row.problem_column}</TableCell>
                <TableCell className='wrap-anywhere whitespace-normal'>{written(row)}</TableCell>
                <TableCell className='text-destructive whitespace-normal'>{row.problem}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label='Rows with a problem' className='flex flex-col gap-3 text-sm md:hidden'>
        {rows.map((row) => (
          <li key={row.line} className='flex flex-col gap-1 rounded-xl border p-3'>
            <strong className='wrap-anywhere'>{rowName(row)}</strong>
            <span className='text-muted-foreground text-xs'>
              Line {row.line}, {row.problem_column}: {written(row)}
            </span>
            <span className='text-destructive'>{row.problem}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** `written` is the stock cell; for a wrong SKU the SKU says more. */
const written = ({ problem_column: column, sku, written: stock }: StockFileRow) =>
  (column === 'sku' ? sku : column === 'stock' ? stock : '') || 'Empty';
