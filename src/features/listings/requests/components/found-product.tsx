import { Badge, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { sizesText } from '../../shared/lib/names';
import { addPath } from '../../shared/lib/paths';
import type { CatalogProduct } from '../../types';
import { addLabel } from '../../catalog/lib/add-label';
import { CheckRowCard } from './check-row-card';

/** A product we have; Add opens its panel in the catalog. */
export function FoundProduct({
  product,
  main = false
}: {
  product: CatalogProduct;
  main?: boolean;
}) {
  const { id, name, brand, image, added } = product;
  const label = addLabel(product);
  return (
    <CheckRowCard
      title={name}
      text={`${brand?.name ?? 'No brand'} · ${sizesText(product)}`}
      picture={image?.sizes?.thumb}
    >
      {added === 'all' ? (
        <Badge variant='success'>You sell it</Badge>
      ) : (
        <Link
          href={addPath(id)}
          aria-label={label.full}
          className={cn(buttonVariants({ size: 'lg', variant: main ? 'default' : 'outline' }))}
        >
          {label.text}
        </Link>
      )}
    </CheckRowCard>
  );
}
