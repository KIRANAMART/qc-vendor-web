import type { StockMovement } from '../../types';

/** What happened, in the words of the shop. */
export function movementTitle({ source, type, pieces }: StockMovement): string {
  switch (source) {
    case 'by_hand':
      return 'Changed by hand';
    case 'file':
      return 'From a file';
    case 'new_goods':
      return pieces < 0 ? 'New goods taken back' : 'New goods';
    case 'taken_off':
      return 'Taken off the list';
    case 'order':
      return type === 'return' ? 'Came back' : 'Order packed';
    case 'store':
      return 'Changed by our team';
  }
}

/** "+24", "−3" with a real minus. */
export const signed = (pieces: number) =>
  pieces > 0
    ? `+${pieces.toLocaleString('en-IN')}`
    : `−${Math.abs(pieces).toLocaleString('en-IN')}`;
