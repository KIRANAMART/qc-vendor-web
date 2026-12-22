export function MapLegend() {
  return (
    <ul className='text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-xs'>
      <li className='flex items-center gap-1.5'>
        <span aria-hidden='true' className='border-primary h-3 w-4 rounded-sm border-2' />
        Taking orders
      </li>
      <li className='flex items-center gap-1.5'>
        <span
          aria-hidden='true'
          className='border-muted-foreground h-3 w-4 rounded-sm border-2 border-dashed'
        />
        Not taking orders
      </li>
    </ul>
  );
}
