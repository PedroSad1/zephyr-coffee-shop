import { CART_STORAGE_KEY, saveCart } from './cart-storage';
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

  describe('another tab', () => {
    const line = { productId: 'a', name: 'A', priceCents: 100, quantity: 2 };
    const otherTabSaves = (key = CART_STORAGE_KEY) => {
      saveCart(localStorage, { lines: [line] });
      window.dispatchEvent(
        new StorageEvent('storage', { key, storageArea: localStorage }),
      );
    };

    it('picks up the cart another tab saved and notifies subscribers', () => {
      const store = createCartStore(localStorage, window);
      const listener = vi.fn();
      store.subscribe(listener);

      otherTabSaves();

      expect(store.getState().lines).toEqual([line]);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('picks up a cart saved between creating the store and subscribing', () => {
      // CartRuntime creates the store while rendering and subscribes in an effect;
      // another tab can save in between, while nothing listens yet.
      const store = createCartStore(localStorage, window);
      otherTabSaves();

      store.subscribe(vi.fn());

      expect(store.getState().lines).toEqual([line]);
    });

    it('ignores changes to other keys', () => {
      const store = createCartStore(localStorage, window);
      const listener = vi.fn();
      store.subscribe(listener);

      otherTabSaves('something-else');

      expect(store.getState().lines).toEqual([]);
      expect(listener).not.toHaveBeenCalled();
    });

    it('stops listening once the last subscriber leaves', () => {
      const store = createCartStore(localStorage, window);
      const listener = vi.fn();
      store.subscribe(listener)();

      otherTabSaves();

      expect(listener).not.toHaveBeenCalled();
    });
  });
});
