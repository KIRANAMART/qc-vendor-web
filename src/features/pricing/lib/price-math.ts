/** Whole percent below the MRP, rounded down like the backend does. */
export const percentOff = (paise: number, mrp: number | null) =>
  mrp === null || mrp <= 0 ? 0 : Math.floor(((mrp - paise) * 100) / mrp);

/** More than 50% away from the price of now, mostly a missing digit. The backend asks then, too. */
export const isUnusual = (old: number | null, next: number) =>
  old !== null && Math.abs(next - old) * 2 > old;

/** "1,245.00" for the text box. */
export const inBox = (paise: number | null) => (paise === null ? '' : (paise / 100).toFixed(2));
