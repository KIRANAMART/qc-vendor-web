import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InventoryPlaceholder } from '@/features/inventory/components/inventory-placeholder';
import { OrdersPlaceholder } from './orders-placeholder';

describe('module placeholders', () => {
  it('orders shows a coming soon card', () => {
    render(<OrdersPlaceholder />);
    expect(screen.getByText('Orders coming soon')).toBeInTheDocument();
  });

  it('inventory shows a coming soon card', () => {
    render(<InventoryPlaceholder />);
    expect(screen.getByText('Inventory coming soon')).toBeInTheDocument();
  });
});
