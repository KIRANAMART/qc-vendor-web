'use client';

import { Input } from '@kiranamart/ui-web';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import type { FoundPlace, MapAdapter, MapPoint } from '../types';
import { PlaceOption } from './place-option';

const MIN_LETTERS = 3;
const WAIT_MS = 300;

/** Suggestions while typing, from 3 letters (VND-W4). Arrow keys and Enter pick one. */
export function AddressSearch({
  search,
  near,
  onPick
}: {
  search: MapAdapter['searchAddress'];
  near: MapPoint;
  onPick: (place: FoundPlace) => void;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), WAIT_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const long = query.length >= MIN_LETTERS && text.trim().length >= MIN_LETTERS;
  const found = useQuery({
    queryKey: ['address-search', query, near],
    queryFn: () => search(query, near),
    enabled: open && long,
    retry: false,
    placeholderData: keepPreviousData
  });
  const places = open && long ? (found.data ?? []) : [];
  const current = Math.min(active, places.length - 1);
  const message = !(open && long)
    ? null
    : found.isError
      ? "Couldn't search now. Tap the map to place the pin."
      : found.data?.length === 0
        ? 'No address found. Try the area, or tap the map.'
        : null;

  const pick = (place: FoundPlace) => {
    setText(place.street);
    setOpen(false);
    onPick(place);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault(); // Enter would save the form
      if (places[current]) pick(places[current]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    } else if (places.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current + step + places.length) % places.length);
    }
  };

  return (
    <div
      className='absolute inset-x-2 top-2 z-10 flex flex-col gap-1'
      onBlur={() => setOpen(false)}
    >
      <Input
        role='combobox'
        aria-label='Search your shop address'
        aria-expanded={places.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={places.length > 0 ? `${id}-${current}` : undefined}
        aria-autocomplete='list'
        placeholder='Search your shop address'
        autoComplete='off'
        maxLength={200}
        value={text}
        className='bg-background h-10'
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      <div
        id={`${id}-list`}
        role='listbox'
        aria-label='Addresses'
        hidden={places.length === 0}
        className='bg-popover flex max-h-52 flex-col overflow-y-auto rounded-lg border p-1 shadow-md'
      >
        {places.map((place, i) => (
          <PlaceOption
            key={place.id}
            id={`${id}-${i}`}
            place={place}
            selected={i === current}
            onPick={() => pick(place)}
          />
        ))}
      </div>
      <p role='status' className='bg-background rounded-lg px-2 py-1.5 text-xs empty:hidden'>
        {message}
      </p>
    </div>
  );
}
