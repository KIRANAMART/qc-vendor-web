/**
 * The number under a barcode: 8, 12, 13 or 14 digits. The last digit is worked out from the others,
 * so most typing mistakes are found (same rule as the backend).
 */
export function barcodeProblem(code: string): string | null {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) {
    return 'Enter the 8, 12, 13 or 14 digits under the barcode';
  }
  const sum = [...code]
    .toReversed()
    .reduce((total, digit, place) => total + Number(digit) * (place % 2 === 1 ? 3 : 1), 0);
  return sum % 10 === 0 ? null : 'Check the number, one digit is wrong';
}

/** 13 and 14 digits can name the same code: 0 in front changes nothing. */
export const barcodeKey = (code: string) => code.padStart(14, '0');
