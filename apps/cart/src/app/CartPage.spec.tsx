import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { saveCart } from './cart-storage';
import { createCartStore } from './cart-store';
import CartPage from './CartPage';

const huila = {
  productId: 'colombia-huila',
  name: 'Colombia Huila',
  priceCents: 1650,
  quantity: 2,
};
const kenya = {
  productId: 'kenya-nyeri-aa',
  name: 'Kenya Nyeri AA',
  priceCents: 2150,
  quantity: 1,
};

function renderPage() {
  const store = createCartStore(localStorage);
  render(
    <MemoryRouter>
      <CartPage store={store} />
    </MemoryRouter>,
  );
  return store;
}

describe('CartPage', () => {
  beforeEach(() => localStorage.clear());

  it('shows an empty state with a link back to the catalog', () => {
    renderPage();
    expect(
      screen.getByRole('heading', { name: /your cart is empty/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /browse coffees/i }),
    ).toHaveAttribute('href', '/');
  });

  it('lists each line with unit price, quantity and line total', () => {
    saveCart(localStorage, { lines: [huila, kenya] });
    renderPage();

    const row = screen.getByRole('listitem', { name: 'Colombia Huila' });
    expect(within(row).getByText('$16.50 each')).toBeInTheDocument();
    expect(
      within(row).getByRole('spinbutton', { name: /quantity/i }),
    ).toHaveValue(2);
    expect(within(row).getByText('$33.00')).toBeInTheDocument();
  });

  it('shows the order total', () => {
    saveCart(localStorage, { lines: [huila, kenya] });
    renderPage();
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$54.50');
  });

  it('updates the quantity', async () => {
    saveCart(localStorage, { lines: [huila] });
    const store = renderPage();
    const input = screen.getByRole('spinbutton', { name: /quantity/i });

    await userEvent.clear(input);
    await userEvent.type(input, '3');

    expect(store.getState().lines[0]?.quantity).toBe(3);
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$49.50');
  });

  it('removes a line', async () => {
    saveCart(localStorage, { lines: [huila, kenya] });
    renderPage();

    await userEvent.click(
      screen.getByRole('button', { name: /remove colombia huila/i }),
    );

    expect(
      screen.queryByRole('listitem', { name: 'Colombia Huila' }),
    ).not.toBeInTheDocument();
  });

  it('sends the customer to the checkout micro-frontend', () => {
    saveCart(localStorage, { lines: [huila, kenya] });
    renderPage();

    expect(screen.getByRole('link', { name: /checkout/i })).toHaveAttribute(
      'href',
      '/checkout',
    );
    expect(
      screen.queryByRole('button', { name: /place order/i }),
    ).not.toBeInTheDocument();
  });
});
