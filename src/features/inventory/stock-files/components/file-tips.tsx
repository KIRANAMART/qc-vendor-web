import { TitledCard } from '@/components/titled-card';

export function FileTips() {
  return (
    <TitledCard title='Good to know'>
      <ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm'>
        <li>
          A row needs <strong>sku</strong> and <strong>stock</strong>. Stock is everything on the
          shelf, also pieces promised to open orders.
        </li>
        <li>
          Rows you don&apos;t change stay as they are, also when something was packed since the
          download.
        </li>
        <li>
          Empty stock changes nothing. Write <strong>0</strong> when nothing is left.
        </li>
        <li>A row with a problem is left out, the others are saved.</li>
      </ul>
    </TitledCard>
  );
}
