'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn
} from '@kiranamart/ui-web';

const ALL = 'all';

/** "Category: All". An empty value means everything. */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
  className
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className?: string;
}) {
  const items = [{ value: ALL, label: `${label}: All` }, ...options];
  return (
    <Select
      items={items}
      value={value || ALL}
      onValueChange={(next) => onChange(next === ALL ? '' : String(next))}
    >
      <SelectTrigger
        aria-label={label}
        className={cn('w-full min-w-0 data-[size=default]:h-10 md:w-48', className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
