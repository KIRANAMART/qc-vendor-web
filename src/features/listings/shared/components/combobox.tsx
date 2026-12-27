'use client';

import { Input, cn } from '@kiranamart/ui-web';
import { useId, useState, type KeyboardEvent } from 'react';

export interface ComboboxOption {
  id: string;
  label: string;
  /** Small line under it. */
  hint?: string;
}

/** A text box with suggestions. Arrow keys and Enter pick one, Escape closes the list. */
export function Combobox({
  id,
  text,
  options,
  onText,
  onPick,
  onOpen,
  onBlur,
  none,
  placeholder,
  maxLength = 120,
  disabled,
  invalid,
  describedBy
}: {
  /** Of the text box, so a label can point to it. */
  id: string;
  text: string;
  options: ComboboxOption[];
  onText: (text: string) => void;
  onPick: (option: ComboboxOption) => void;
  onOpen?: () => void;
  onBlur?: () => void;
  /** Said when the list is open and empty. */
  none?: string;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const shown = open && !disabled ? options : [];
  const current = Math.min(active, shown.length - 1);

  const show = () => {
    setOpen(true);
    onOpen?.();
  };
  const pick = (option: ComboboxOption) => {
    setOpen(false);
    setActive(-1);
    onPick(option);
  };
  const move = (step: number) => {
    show();
    if (shown.length === 0) return;
    const next = current < 0 && step < 0 ? shown.length - 1 : current + step;
    const index = (next + shown.length) % shown.length;
    setActive(index);
    document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault(); // Enter would send the form
      const option = shown[current] ?? (shown.length === 1 ? shown[0] : undefined);
      if (option) pick(option);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className='relative'>
      <Input
        id={id}
        role='combobox'
        aria-expanded={shown.length > 0}
        aria-controls={`${listId}-list`}
        aria-activedescendant={current >= 0 ? `${listId}-${current}` : undefined}
        aria-autocomplete='list'
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete='off'
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        value={text}
        onFocus={show}
        onClick={show}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
          onBlur?.();
        }}
        onChange={(event) => {
          onText(event.target.value);
          setActive(-1);
          show();
        }}
        onKeyDown={onKeyDown}
      />
      <div
        id={`${listId}-list`}
        role='listbox'
        aria-label='Suggestions'
        className={cn(
          'bg-popover absolute inset-x-0 top-full z-20 mt-1 max-h-60 flex-col overflow-y-auto rounded-lg border p-1 shadow-md',
          shown.length > 0 ? 'flex' : 'hidden'
        )}
      >
        {shown.map((option, i) => (
          <div
            key={option.id}
            id={`${listId}-${i}`}
            role='option'
            tabIndex={-1}
            aria-selected={i === current}
            className={cn(
              'flex min-h-10 cursor-pointer flex-col justify-center rounded-md px-2 py-1.5 text-sm',
              i === current ? 'bg-primary/10' : 'hover:bg-muted'
            )}
            // Before the text box loses focus and closes the list.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => pick(option)}
            onKeyDown={(event) => event.key === 'Enter' && pick(option)}
          >
            <span className='font-medium'>{option.label}</span>
            {option.hint && <span className='text-muted-foreground text-xs'>{option.hint}</span>}
          </div>
        ))}
      </div>
      <p role='status' className='text-muted-foreground mt-1 text-xs empty:hidden'>
        {open && shown.length === 0 && none}
      </p>
    </div>
  );
}
