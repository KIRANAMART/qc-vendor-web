import type { CatalogProduct } from '../../types';

/** What a brand asks of the price, so nobody is surprised on the price screen. */
export function brandRuleText({ brand }: Pick<CatalogProduct, 'brand'>): string {
  if (brand?.price_rule === 'mrp_only') return `${brand.name} products are sold at MRP only.`;
  if (brand?.price_rule === 'max_discount' && brand.max_discount_percent !== null) {
    return `${brand.name} products are sold at most ${brand.max_discount_percent}% below MRP.`;
  }
  return '';
}
