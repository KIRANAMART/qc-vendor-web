import type {
  AgainRequestBody,
  PackUnit,
  PhotoKind,
  ProductRequest,
  RequestOptions,
  ShopCategory
} from '../../types';
import { toPaise } from '../../shared/lib/money';

export interface FormPhoto {
  /** Of the upload, or of the photo in the request that is sent again. */
  id: string;
  from: 'upload' | 'request';
  kind: PhotoKind;
  file_name: string;
  url: string;
}

export interface FormSize {
  size: string;
  unit: PackUnit | undefined;
  mrp: string;
  barcode: string;
}

/** The form as it is typed. Numbers stay text until they are sent. */
export interface RequestValues {
  photos: FormPhoto[];
  name: string;
  brand_name: string;
  unbranded: boolean;
  category_id: string;
  no_prescription_needed: boolean;
  sold_as: 'packed' | 'loose';
  sizes: FormSize[];
  food_type: string | undefined;
  storage: string | undefined;
  shelf_life: string;
  country_of_origin: string | undefined;
  maker: string;
  care: string;
  fssai: string;
  ingredients: string;
  location_ids: string[];
}

/** What the form needs to know about the shop and our catalog. */
export interface RequestRules {
  categories: ShopCategory[];
  options: RequestOptions;
  /** Stock in our dark stores: no location is asked. */
  dark: boolean;
}

export const EMPTY_SIZE: FormSize = { size: '', unit: undefined, mrp: '', barcode: '' };
const INDIA = 'in';

export function emptyValues(
  { options }: RequestRules,
  start: { name?: string; barcode?: string; location_ids: string[] }
): RequestValues {
  return {
    photos: [],
    name: start.name ?? '',
    brand_name: '',
    unbranded: false,
    category_id: '',
    no_prescription_needed: false,
    sold_as: 'packed',
    sizes: [{ ...EMPTY_SIZE, barcode: start.barcode ?? '' }],
    food_type: undefined,
    storage: undefined,
    shelf_life: '',
    country_of_origin: options.countries.some(({ code }) => code === INDIA) ? INDIA : undefined,
    maker: '',
    care: '',
    fssai: '',
    ingredients: '',
    location_ids: start.location_ids
  };
}

/** Send again starts from the old answers and photos. */
export function valuesOf(request: ProductRequest, ownLocationIds: string[]): RequestValues {
  const { label } = request;
  return {
    photos: request.photos.map(({ id, kind, file_name, url }) => ({
      id,
      from: 'request',
      kind,
      file_name,
      url
    })),
    name: request.name,
    brand_name: request.brand_name ?? '',
    unbranded: request.unbranded,
    category_id: request.category.id,
    // Asked again: the vendor confirms it for each request.
    no_prescription_needed: false,
    sold_as: request.sold_as,
    sizes: request.sizes.map(({ size, unit, mrp_paise, barcode }) => ({
      size: String(size),
      unit,
      mrp: (mrp_paise / 100).toFixed(2),
      barcode: barcode ?? ''
    })),
    food_type: request.food_type ?? undefined,
    storage: request.storage ?? undefined,
    shelf_life: request.shelf_life === null ? '' : String(request.shelf_life),
    country_of_origin: request.country_of_origin ?? undefined,
    maker: label.maker ?? '',
    care: label.care ?? '',
    fssai: label.fssai ?? '',
    ingredients: label.ingredients ?? '',
    // One may have been removed since.
    location_ids: request.location_ids.filter((id) => ownLocationIds.includes(id))
  };
}

const PHOTO_ORDER: PhotoKind[] = ['front', 'back', 'other'];

export const categoryOf = ({ categories }: RequestRules, id: string) =>
  categories.find((category) => category.id === id);

const text = (value: string) => value.trim() || null;

/** Only what this kind of product is asked for: the backend refuses the rest. */
export function toBody(values: RequestValues, rules: RequestRules): AgainRequestBody {
  const category = categoryOf(rules, values.category_id);
  const packed = values.sold_as === 'packed';
  return {
    name: values.name.trim(),
    ...(values.unbranded ? { unbranded: true } : { brand_name: values.brand_name.trim() }),
    category_id: values.category_id,
    sold_as: values.sold_as,
    ...(category?.medicine && { no_prescription_needed: values.no_prescription_needed }),
    ...(category?.food && {
      food_type: values.food_type,
      shelf_life: Number(values.shelf_life)
    }),
    storage: values.storage,
    country_of_origin: values.country_of_origin,
    ...(packed && {
      label: {
        maker: text(values.maker),
        care: text(values.care),
        fssai: category?.food ? text(values.fssai) : null,
        ingredients: text(values.ingredients)
      }
    }),
    sizes: values.sizes.map(({ size, unit, mrp, barcode }) => ({
      size: Number(size),
      unit: unit!,
      mrp_paise: toPaise(mrp)!,
      ...(packed && barcode.trim() && { barcode: barcode.replaceAll(/\s/g, '') })
    })),
    photos: values.photos
      .toSorted((a, b) => PHOTO_ORDER.indexOf(a.kind) - PHOTO_ORDER.indexOf(b.kind))
      .map(({ id, from, kind }) => ({
        // A loose item has no label, so no back.
        kind: !packed && kind === 'back' ? 'other' : kind,
        ...(from === 'upload' ? { upload_id: id } : { photo_id: id })
      })),
    ...(rules.dark ? {} : { location_ids: values.location_ids })
  };
}
