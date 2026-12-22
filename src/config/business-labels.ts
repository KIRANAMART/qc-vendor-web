// Words for a vendor's business, used by the registration and the business profile.
import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];
export type Choice = { value: string; label: string; description?: string };

export const BUSINESS_TYPES: Record<Schemas['BusinessType'], string> = {
  proprietorship: 'Proprietorship',
  partnership: 'Partnership',
  llp: 'LLP',
  private_limited: 'Private limited',
  other: 'Other'
};

export const PRODUCT_GROUPS: Record<Schemas['ProductGroup'], string> = {
  grocery: 'Grocery',
  fruits_vegetables: 'Fruits and vegetables',
  dairy: 'Dairy',
  frozen: 'Frozen',
  basic_medicines: 'Basic medicines'
};

export const DELIVERY_MODES: Record<Schemas['DeliveryMode'], string> = {
  own_delivery: 'Own delivery',
  company_delivery: 'Company delivery',
  dark_store_stock: 'Dark store stock'
};

export const DELIVERY_CHOICES: (Choice & { value: Schemas['DeliveryMode'] })[] = [
  {
    value: 'own_delivery',
    label: DELIVERY_MODES.own_delivery,
    description: 'Your own riders deliver from your shop'
  },
  {
    value: 'company_delivery',
    label: DELIVERY_MODES.company_delivery,
    description: 'Our riders pick up from your shop, you pay for it'
  },
  {
    value: 'dark_store_stock',
    label: DELIVERY_MODES.dark_store_stock,
    description: 'You keep stock in our dark store, we deliver'
  }
];
