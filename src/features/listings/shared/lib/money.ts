/** 24500 -> "₹245.00", in Indian style: 1000000 -> "₹10,000.00". */
export const formatPaise = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "1,245.5" or "₹ 1245.50" -> 124550. Null when it is no amount with up to 2 decimals. */
export function toPaise(text: string): number | null {
  const amount = text.replaceAll(/[₹,\s]/g, '');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(amount)) return null;
  const [rupees, paise = ''] = amount.split('.');
  return Number(rupees) * 100 + Number(paise.padEnd(2, '0'));
}
