'use client';

import { Input } from '@kiranamart/ui-web';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import type { FoundPlace, MapPoint, PlaceFinder, PlaceSuggestion } from '../types';
import { PlaceOption } from './place-option';

const MIN_LETTERS = 3;
const WAIT_MS = 300;
const newSession = () => crypto.randomUUID();

/** Suggestions while typing, from 3 letters (VND-W4). Arrow keys and Enter pick one. */
export function AddressSearch({
  places: finder,
  near,
  onPick
}: {
  places: PlaceFinder;
  near: MapPoint;
  onPick: (place: FoundPlace) => void;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // All searches up to the picked place are one session, so it ends there.
  const [session, setSession] = useState(newSession);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), WAIT_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const long = query.length >= MIN_LETTERS && text.trim().length >= MIN_LETTERS;
  const found = useQuery({
    // Not the session: the same text has the same answer.
    queryKey: ['address-search', query, near],
    queryFn: () => finder.suggest(query, near, session),
    enabled: open && long,
    retry: false,
    placeholderData: keepPreviousData
  });
  const details = useMutation({
    mutationFn: ({ id: placeId }: PlaceSuggestion) => finder.details(placeId, session)
  });
  const places = open && long ? (found.data ?? []) : [];
  const current = Math.min(active, places.length - 1);
  const message = !(open && long)
    ? details.isError
      ? "Couldn't open this address. Pick it again, or tap the map to place the pin."
      : details.isPending
        ? 'Opening the address…'
        : null
    : found.isError
      ? "Couldn't search now. Tap the map to place the pin."
      : found.data?.length === 0
        ? 'No address found. Try the area, or tap the map.'
        : null;

  const pick = (place: PlaceSuggestion) => {
    setText(place.title);
    setOpen(false);
    // Here and not in useMutation: these are dropped after reset().
    details.mutate(place, {
      onSuccess: (found) => {
        setSession(newSession());
        onPick(found);
      }
    });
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
          // Typing on: the answer for an earlier pick must not move the pin any more.
          details.reset();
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
