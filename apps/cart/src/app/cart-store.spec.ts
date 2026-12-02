import { saveCart } from './cart-storage';
import { createCartStore } from './cart-store';

describe('createCartStore', () => {
  beforeEach(() => localStorage.clear());

  it('hydrates from storage', () => {
    const line = { productId: 'a', name: 'A', priceCents: 100, quantity: 1 };
    saveCart(localStorage, { lines: [line] });
    expect(createCartStore(localStorage).getState().lines).toEqual([line]);
  });

  it('notifies subscribers on dispatch and stops after unsubscribe', () => {
    const store = createCartStore(localStorage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.dispatch({ type: 'clear' });
    unsubscribe();
    store.dispatch({ type: 'clear' });

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
