/** Title and one line under it, the top of every page of the registration. */
export function PageHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className='flex flex-col gap-1'>
      <h1 className='text-xl font-bold tracking-tight md:text-2xl'>{title}</h1>
      {children && <p className='text-muted-foreground text-sm'>{children}</p>}
    </div>
  );
}
