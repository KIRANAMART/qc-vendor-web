type PageHeaderProps = {
  title: string;
  description?: string;
  /** Buttons on the right (full width under the title on phones), e.g. "+ Add staff". */
  actions?: React.ReactNode;
  /** Breadcrumbs above the title. */
  breadcrumbs?: React.ReactNode;
};

// Heading block at the top of every portal page.
export function PageHeader({ title, description, actions, breadcrumbs }: PageHeaderProps) {
  return (
    <div className='flex flex-col gap-2'>
      {breadcrumbs}
      <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
        <div className='flex flex-col gap-1'>
          <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
          {description ? <p className='text-muted-foreground'>{description}</p> : null}
        </div>
        {actions}
      </div>
    </div>
  );
}
