import { emit } from '@coffee/contracts';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Header } from './Header';

function renderHeader() {
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>,
  );
}

describe('Header', () => {
  it('links the brand to the catalog', () => {
    renderHeader();
    expect(screen.getByRole('link', { name: /bean & brew/i })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('links to the cart without a badge when empty', () => {
    renderHeader();
    expect(screen.getByRole('link', { name: 'Cart' })).toHaveAttribute(
      'href',
      '/cart',
    );
    expect(screen.queryByTestId('cart-count')).not.toBeInTheDocument();
  });

  it('shows the item count from cart:updated', () => {
    renderHeader();
    act(() => emit('cart:updated', { itemCount: 4, totalCents: 6000 }));
    expect(screen.getByTestId('cart-count')).toHaveTextContent('4');
    expect(
      screen.getByRole('link', { name: 'Cart, 4 items' }),
    ).toBeInTheDocument();
  });
});
