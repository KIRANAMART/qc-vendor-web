import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];

/** One pack size at one location, or together in all our dark stores, with its numbers. */
export type StockItem = Schemas['VendorStockResource'];
export type StockStatus = StockItem['status'];
export type StockMovement = Schemas['VendorMovementResource'];
export type ReservedPieces = Schemas['VendorReservedResource'];
/** Every number is saved on its own: `failed` names the ones that were not. */
export type CountResult = Schemas['ChangedVendorStockResource'];
export type FailedCount = CountResult['failed'][number];
export type StockFile = Schemas['StockFileResource'];
export type StockFileRow = Schemas['StockFileRowResource'];
