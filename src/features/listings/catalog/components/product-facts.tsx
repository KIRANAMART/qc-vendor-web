import { DetailList, type DetailRow } from '@/components/detail-list';
import { ProductPicture } from '../../shared/components/product-picture';
import type { CatalogProductDetails } from '../../types';

/** Read only: to check that it is really the same product. */
export function ProductFacts({ details }: { details: CatalogProductDetails }) {
  const { product, attributes, label, images } = details;
  const barcodes = product.pack_sizes.flatMap(({ barcode }) => (barcode ? [barcode] : []));
  const optional: DetailRow[] = [
    ['Maker', label.maker],
    ['Importer', label.importer],
    ['Customer care', label.care],
    ['FSSAI', label.fssai],
    ['Ingredients', label.ingredients],
    ['Nutrition', label.nutrition],
    ['Barcodes', barcodes.join(', ')]
  ];
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        {images.map((image, i) => (
          <ProductPicture
            key={image.id}
            src={image.sizes?.card}
            alt={image.alt_text ?? `${product.name}, photo ${i + 1}`}
            size='lg'
          />
        ))}
      </div>
      {details.description && <p>{details.description}</p>}
      <DetailList
        rows={[
          ['Brand', product.brand?.name ?? 'No brand'],
          ['Category', product.category.path.join(' / ')],
          ...attributes.map(({ name, display }): DetailRow => [name, display]),
          ...optional.filter(([, value]) => value)
        ]}
      />
      <p className='text-muted-foreground'>Something wrong here? Tell partner support.</p>
    </div>
  );
}
