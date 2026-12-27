import { z } from 'zod';
import { toPaise } from '../../shared/lib/money';
import type { PackUnit } from '../../types';
import { barcodeKey, barcodeProblem } from '../lib/barcode';
import { categoryOf, type FormSize, type RequestRules, type RequestValues } from '../lib/values';

const MAX_PAISE = 9_999_999;

/** 0.5 l is the same size as 500 ml. */
const BASE: Record<PackUnit, [factor: number, kind: string]> = {
  g: [1, 'g'],
  kg: [1000, 'g'],
  ml: [1, 'ml'],
  l: [1000, 'ml'],
  piece: [1, 'piece'],
  pack: [1, 'pack']
};

const isSize = (text: string) => /^\d{1,6}(\.\d{1,3})?$/.test(text.trim()) && Number(text) > 0;

type Problem = [path: (string | number)[], message: string];

function sizeProblems({ sizes, sold_as }: RequestValues): Problem[] {
  const problems: Problem[] = [];
  const amounts = new Map<string, string>();
  const codes = new Set<string>();
  sizes.forEach((row: FormSize, i) => {
    const add = (field: keyof FormSize, message: string) =>
      problems.push([['sizes', i, field], message]);
    if (!row.size.trim()) add('size', 'Enter a size');
    else if (!isSize(row.size)) add('size', 'Enter a number above 0');
    if (!row.unit) add('unit', 'Pick a unit');
    if (isSize(row.size) && row.unit) {
      const [factor, kind] = BASE[row.unit];
      const amount = `${Math.round(Number(row.size) * factor * 1000)} ${kind}`;
      const same = amounts.get(amount);
      if (same) add('size', `Same as ${same}`);
      else amounts.set(amount, `${row.size.trim()} ${row.unit}`);
    }
    const paise = toPaise(row.mrp);
    const price = sold_as === 'packed' ? 'the MRP' : 'the usual price';
    if (!row.mrp.trim()) add('mrp', `Enter ${price}`);
    else if (!paise || paise > MAX_PAISE) add('mrp', 'Enter an amount from 0.01 to 99,999.99');
    const barcode = row.barcode.replaceAll(/\s/g, '');
    if (sold_as === 'loose' || !barcode) return;
    const wrong = barcodeProblem(barcode);
    if (wrong) add('barcode', wrong);
    else if (codes.has(barcodeKey(barcode))) add('barcode', 'You used this barcode twice');
    codes.add(barcodeKey(barcode));
  });
  return problems;
}

function problemsOf(values: RequestValues, rules: RequestRules): Problem[] {
  const problems: Problem[] = [];
  const add = (field: keyof RequestValues, message: string) => problems.push([[field], message]);
  const category = categoryOf(rules, values.category_id);
  const packed = values.sold_as === 'packed';
  const has = (kind: string) => values.photos.some((photo) => photo.kind === kind);

  if (!has('front')) add('photos', packed ? 'Add a photo of the front' : 'Add a photo of the item');
  if (packed && !has('back')) add('photos', 'Add a photo of the back with the label');

  const name = values.name.trim();
  if (name.length < 3 || name.length > 120) add('name', 'Enter 3 to 120 letters');
  if (!values.unbranded && !values.brand_name.trim()) {
    add('brand_name', 'Enter the brand, or tick "It has no brand"');
  }
  if (!category) add('category_id', 'Pick a category');
  if (category?.medicine && !values.no_prescription_needed) {
    add('no_prescription_needed', 'We only sell medicines that need no prescription');
  }
  if (category?.medicine && !packed) add('sold_as', 'Medicines are only sold in closed packs');

  // Its questions are shown until a category says otherwise (request-form.tsx).
  if (category?.food ?? true) {
    const { min, max } = rules.options.shelf_life_days;
    const days = values.shelf_life.trim();
    if (!values.food_type) add('food_type', 'Pick one');
    if (!/^\d{1,5}$/.test(days) || Number(days) < min || Number(days) > max) {
      add('shelf_life', `Enter ${min} to ${max.toLocaleString('en-IN')} days`);
    }
    if (packed && values.fssai.trim() && !/^\d{14}$/.test(values.fssai.trim())) {
      add('fssai', 'The FSSAI number has 14 digits');
    }
  }
  if (!values.storage) add('storage', 'Pick one');
  if (!values.country_of_origin) add('country_of_origin', 'Pick one');
  if (!rules.dark && values.location_ids.length === 0) {
    add('location_ids', 'Pick at least one location');
  }
  return [...problems, ...sizeProblems(values)];
}

/** The same rules as the backend (RequestRules, ProductRequestRequest), which checks them again. */
export const requestSchema = (rules: RequestRules) =>
  z.custom<RequestValues>().superRefine((values, context) => {
    for (const [path, message] of problemsOf(values, rules)) {
      context.addIssue({ code: 'custom', path, message });
    }
  });
