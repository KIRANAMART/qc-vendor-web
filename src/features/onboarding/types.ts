import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];

export type OwnApplication = Schemas['OwnApplicationResource'];
export type ApplicationFile = Schemas['OwnApplicationDocumentResource'];
export type ApplicationEvent = Schemas['OwnApplicationEventResource'];
export type ApplicationStatus = Schemas['VendorApplicationStatus'];
export type RequestedChange = OwnApplication['requested_changes'][number];
export type CodeSent = Schemas['RegistrationCodeSentResource'];
export type CityOption = Schemas['CityOptionResource'];

export type SaveStep = Schemas['RegistrationStep'];
export type DocumentType = Schemas['DocumentType'];
/** What staff can ask to change: a file with the numbers next to it, or a typed detail. */
export type ChangeItem = Schemas['ChangeItem'];
export type ProductGroup = Schemas['ProductGroup'];

/** One entry of missing[] in a 409 VENDOR_APPLICATION_INCOMPLETE. */
export interface MissingThing {
  step: SaveStep;
  item: ChangeItem;
  field: string;
  message: string;
}
