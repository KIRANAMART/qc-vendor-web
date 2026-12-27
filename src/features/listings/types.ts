import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];

/** One pack size at one location of the vendor. */
export type Listing = Schemas['ListingResource'];
export type ListingStatus = Schemas['ListingStatus'];
export type CatalogProduct = Schemas['CatalogProductResource'];
export type CatalogProductDetails = Schemas['CatalogProductDetailsResource'];
export type CatalogPackSize = CatalogProduct['pack_sizes'][number];
export type ProductImage = Schemas['ImageSummaryResource'];
export type ShopCategory = Schemas['ShopCategoryResource'];

export type RequestListItem = Schemas['OwnProductRequestListItemResource'];
export type ProductRequest = Schemas['OwnProductRequestResource'];
export type RequestStatus = Schemas['ProductRequestStatus'];
export type RejectReason = Schemas['ProductRequestRejectReason'];
export type CheckedProduct = Schemas['CheckedProductResource'];
export type PhotoKind = Schemas['RequestPhotoKind'];
export type UploadedPhoto = Schemas['RequestPhotoUploadResource'];
export type PackUnit = Schemas['PackUnit'];
export type NewRequestBody = Schemas['ProductRequestRequest'];
export type AgainRequestBody = Schemas['SendProductRequestAgainRequest'];

export interface Option {
  code: string;
  label: string;
}

/** The contract types the three lists as unknown[]; the backend sends { code, label }. */
export type RequestOptions = Omit<
  Schemas['RequestOptionsResource'],
  'food_types' | 'storages' | 'countries'
> & { food_types: Option[]; storages: Option[]; countries: Option[] };
