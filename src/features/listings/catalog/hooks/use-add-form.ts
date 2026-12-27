'use client';

import { useState } from 'react';
import type { OwnLocation } from '@/features/locations/types';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import { plural } from '../../shared/lib/names';
import type { CatalogProduct } from '../../types';
import { useAddListings } from '../api/use-add-listings';
import { soldEverywhere, soldText } from '../lib/sold-at';

/** State of the add panel: ticks, checks and the answer of the server. */
export function useAddForm({
  product,
  locations,
  dark,
  onProblems,
  onAdded
}: {
  product: CatalogProduct;
  locations: OwnLocation[];
  /** Stock in our dark stores: no location is asked. */
  dark: boolean;
  onProblems: () => void;
  onAdded: (message: string) => void;
}) {
  const add = useAddListings();
  const options = product.pack_sizes.map((size) => ({
    size,
    locked: soldEverywhere(size, locations, dark),
    hint: soldText(size, locations, dark)
  }));
  const free = options.filter(({ locked }) => !locked).map(({ size }) => size.id);
  const [sizes, setSizes] = useState(() => (free.length === 1 ? free : []));
  const [places, setPlaces] = useState(() =>
    locations.length === 1
      ? [locations[0].id]
      : locations.filter(({ status }) => status !== 'setup').map(({ id }) => id)
  );
  const [checked, setChecked] = useState(false);

  // After the refetch a size that was just added is locked, so it doesn't count any more.
  const picked = sizes.filter((id) => free.includes(id));
  const sizesError = picked.length === 0 ? 'Pick at least one size' : null;
  const placesError = !dark && places.length === 0 ? 'Pick at least one location' : null;
  const { error } = add;
  const code = error instanceof ApiError ? error.code : null;

  return {
    options,
    sizes: picked,
    setSizes,
    places,
    setPlaces,
    sizesError: checked ? sizesError : null,
    placesError: checked ? placesError : null,
    nothingLeft: free.length === 0,
    pending: add.isPending,
    /** Our staff hid it while the panel was open: only Close is left. */
    gone: code === 'PRODUCT_NOT_ON_SALE',
    problem: error && code !== 'PRODUCT_NOT_ON_SALE' ? failureText('add it', error) : null,
    submit: async () => {
      setChecked(true);
      if (sizesError || placesError) {
        onProblems();
        return;
      }
      try {
        const { added } = await add.mutateAsync({
          product_id: product.id,
          pack_size_ids: picked,
          ...(dark ? {} : { location_ids: places })
        });
        const where = !dark && places.length > 1 ? ` at ${plural(places.length, 'location')}` : '';
        onAdded(
          added > 0 ? `${plural(picked.length, 'size')} added${where}` : 'You sell it there already'
        );
      } catch {
        // Shown in the panel.
      }
    }
  };
}
