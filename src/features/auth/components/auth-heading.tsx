/** Title + one line under it, the top of every sign-in screen (IAM-W6.1). */
export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className='flex flex-col gap-1'>
      <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
      {children ? <p className='text-muted-foreground text-sm'>{children}</p> : null}
    </div>
  );
}
