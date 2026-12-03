import { emit, subscribe, type CartEventMap } from '@coffee/contracts';
import { products } from '@coffee/data';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProductPage from './ProductPage';

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/product/:id" element={<ProductPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const product = products[2];
if (!product) throw new Error('catalog needs at least 3 products');

describe('ProductPage', () => {
  it('shows the product details', () => {
    renderAt(`/product/${product.id}`);
    expect(
      screen.getByRole('heading', { level: 1, name: product.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(product.origin)).toBeInTheDocument();
    for (const note of product.tastingNotes) {
      expect(screen.getByText(note)).toBeInTheDocument();
    }
    expect(screen.getByText('$16.50')).toBeInTheDocument();
  });

  it('adds the product to the cart', async () => {
    const added: CartEventMap['cart:add'][] = [];
    const stop = subscribe('cart:add', (d) => added.push(d));
    renderAt(`/product/${product.id}`);
    act(() => emit('cart:updated', { itemCount: 0, totalCents: 0 }));

    await userEvent.click(screen.getByRole('button', { name: /add to cart/i }));

    expect(added).toHaveLength(1);
    expect(added[0]?.productId).toBe(product.id);
    stop();
  });

  it('shows a not-found message with a way back for an unknown id', () => {
    renderAt('/product/does-not-exist');
    expect(
      screen.getByRole('heading', { name: /product not found/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to all coffees/i }),
    ).toHaveAttribute('href', '/');
  });
});
