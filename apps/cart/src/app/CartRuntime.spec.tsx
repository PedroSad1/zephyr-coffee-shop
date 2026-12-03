import { emit, subscribe, type CartSummary } from '@coffee/contracts';
import { act, render } from '@testing-library/react';
import { CART_STORAGE_KEY, loadCart, saveCart } from './cart-storage';
import { createCartStore } from './cart-store';
import CartRuntime from './CartRuntime';

const addHuila = {
  productId: 'colombia-huila',
  name: 'Colombia Huila',
  priceCents: 1650,
  quantity: 1,
};

function recordUpdates() {
  const updates: CartSummary[] = [];
  const stop = subscribe('cart:updated', (s) => updates.push(s));
  return { updates, stop };
}

describe('CartRuntime', () => {
  beforeEach(() => localStorage.clear());

  it('renders nothing', () => {
    const { container } = render(
      <CartRuntime store={createCartStore(localStorage)} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('announces the stored cart summary on mount', () => {
    saveCart(localStorage, { lines: [{ ...addHuila, quantity: 2 }] });
    const { updates, stop } = recordUpdates();

    render(<CartRuntime store={createCartStore(localStorage)} />);

    expect(updates.at(-1)).toEqual({
      itemCount: 2,
      totalCents: 3300,
      lines: [{ ...addHuila, quantity: 2 }],
    });
    stop();
  });

  it('adds products from cart:add, persists and announces the new summary', () => {
    const store = createCartStore(localStorage);
    render(<CartRuntime store={store} />);
    const { updates, stop } = recordUpdates();

    act(() => emit('cart:add', addHuila));

    expect(store.getState().lines).toEqual([addHuila]);
    expect(loadCart(localStorage).lines).toEqual([addHuila]);
    expect(updates.at(-1)).toEqual({
      itemCount: 1,
      totalCents: 1650,
      lines: [addHuila],
    });
    stop();
  });

  it('re-announces the current summary on cart:sync-request', () => {
    saveCart(localStorage, { lines: [addHuila] });
    render(<CartRuntime store={createCartStore(localStorage)} />);
    const { updates, stop } = recordUpdates();

    act(() => emit('cart:sync-request', {}));

    expect(updates).toEqual([
      { itemCount: 1, totalCents: 1650, lines: [addHuila] },
    ]);
    stop();
  });

  it('empties the cart when the checkout completes an order', () => {
    saveCart(localStorage, { lines: [addHuila] });
    const store = createCartStore(localStorage);
    render(<CartRuntime store={store} />);

    act(() =>
      emit('checkout:completed', { orderId: 'BB-1', totalCents: 1650 }),
    );

    expect(store.getState().lines).toEqual([]);
    expect(loadCart(localStorage).lines).toEqual([]);
  });

  it('stops listening after unmount', () => {
    const store = createCartStore(localStorage);
    const { unmount } = render(<CartRuntime store={store} />);

    unmount();
    act(() => emit('cart:add', addHuila));

    expect(store.getState().lines).toEqual([]);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });
});

describe('CartRuntime version', () => {
  it('announces the cart build, so the shell can show which version is live', () => {
    const seen = vi.fn();
    const stop = subscribe('app:version', seen);
    render(<CartRuntime store={createCartStore(localStorage)} />);
    expect(seen).toHaveBeenCalledWith(
      expect.objectContaining({ commit: expect.any(String) }),
    );
    stop();
  });
});
