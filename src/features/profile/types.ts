import type { components } from '@kiranamart/api-vendor';

type Schemas = components['schemas'];

export type OwnProfile = Schemas['OwnProfileResource'];
export type Licence = NonNullable<OwnProfile['fssai_licence']>;
