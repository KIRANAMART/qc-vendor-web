import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrdersPlaceholder } from './orders-placeholder';

describe('module placeholders', () => {
  it('orders shows a coming soon card', () => {
    render(<OrdersPlaceholder />);
    expect(screen.getByText('Orders coming soon')).toBeInTheDocument();
  });
});
