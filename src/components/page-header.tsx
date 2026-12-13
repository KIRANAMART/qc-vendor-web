type PageHeaderProps = {
  title: string;
  description?: string;
};

// Heading block at the top of every portal page.
export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <div className='flex flex-col gap-1'>
      <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
      {description ? <p className='text-muted-foreground'>{description}</p> : null}
    </div>
  );
}
