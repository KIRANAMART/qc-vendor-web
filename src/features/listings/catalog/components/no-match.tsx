'use client';

import { Button, buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { PRODUCT_GROUPS } from '@/config/business-labels';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { NothingHere } from '../../shared/components/nothing-here';
import type { UrlState } from '../../shared/hooks/use-url-state';
import { andList } from '../../shared/lib/names';
import { requestFormPath } from '../../shared/lib/paths';

/** Nothing found: ask us for it, or it is a kind of product this shop is not registered for. */
export function NoMatch({
  url,
  outsideGroups,
  canManage
}: {
  url: UrlState;
  outsideGroups: string[];
  canManage: boolean;
}) {
  const sells = useOwnProfile().data?.sells ?? [];
  const search = url.get('q');
  const filtered = ['category', 'brand', 'show'].some((name) => url.get(name));
  const clear = (
    <Button
      variant='outline'
      size='lg'
      onClick={() => url.replace({ q: null, category: null, brand: null, show: null })}
    >
      {filtered ? 'Clear filters' : 'Clear search'}
    </Button>
  );

  if (outsideGroups.length > 0) {
    const groups = andList(sells.map((group) => PRODUCT_GROUPS[group].toLowerCase()));
    return (
      <NothingHere title='You are not registered to sell this' action={clear}>
        We have products for &quot;{search}&quot; in {andList(outsideGroups)}.
        {groups && ` Your shop is registered for ${groups}.`} To add a group, contact partner
        support.
      </NothingHere>
    );
  }
  if (filtered || !search) {
    return (
      <NothingHere title='No products match' action={clear}>
        Try another name or clear the filters.
      </NothingHere>
    );
  }
  return (
    <NothingHere
      title="We don't have this product yet"
      action={
        canManage && (
          <Link href={requestFormPath(search)} className={buttonVariants({ size: 'lg' })}>
            Request a new product
          </Link>
        )
      }
    >
      Nothing matches &quot;{search}&quot;. Check the spelling, or send us the details and photos.
    </NothingHere>
  );
}
