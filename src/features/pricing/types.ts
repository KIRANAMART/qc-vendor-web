import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];

/** One pack size at one location of the vendor, with or without a price. */
export type VendorPrice = Schemas['VendorPriceResource'];
export type PriceChange = Schemas['OwnPriceChangeResource'];
export type OwnMrpRequest = Schemas['OwnMrpRequestResource'];
/** Every price is saved on its own: `failed` names the ones that were not. */
export type SaveResult = Schemas['ChangedListingPricesResource'];
export type FailedPrice = SaveResult['failed'][number];
