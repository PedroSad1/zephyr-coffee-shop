import { useSyncExternalStore } from 'react';
import { cartReducer, type CartAction, type CartState } from './cart-state';
import { CART_STORAGE_KEY, loadCart, saveCart } from './cart-storage';

export interface CartStore {
  getState(): CartState;
  dispatch(action: CartAction): void;
  subscribe(listener: () => void): () => void;
}

/**
 * A minimal external store: the cart remote's single source of truth, persisted on
 * every change.
 *
 * @param tabs where `storage` events arrive (the window). While anyone is subscribed,
 * a cart saved by another tab replaces this one's, so every open tab shows the same
 * cart; `CartRuntime` then announces it with `cart:updated` as for any change.
 */
export function createCartStore(
  storage: Storage,
  tabs?: Pick<Window, 'addEventListener' | 'removeEventListener'>,
): CartStore {
  let state = loadCart(storage);
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  // Fired only in the other tabs, never in the one that wrote.
  const onStorage = (event: StorageEvent) => {
    if (event.storageArea !== storage || event.key !== CART_STORAGE_KEY) return;
    state = loadCart(storage);
    notify();
  };

  return {
    getState: () => state,
    dispatch(action) {
      state = cartReducer(state, action);
      saveCart(storage, state);
      notify();
    },
    subscribe(listener) {
      if (listeners.size === 0 && tabs) {
        tabs.addEventListener('storage', onStorage);
        // Another tab may have saved while nothing listened (e.g. between creating
        // the store and the first subscriber's effect).
        state = loadCart(storage);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          tabs?.removeEventListener('storage', onStorage);
        }
      };
    },
  };
}

let defaultStore: CartStore | undefined;

/**
 * The store shared by everything the cart remote exposes (CartRuntime, CartPage).
 * Created lazily so importing this module has no side effects.
 */
export function getCartStore(): CartStore {
  defaultStore ??= createCartStore(window.localStorage, window);
  return defaultStore;
}

export function useCartState(store: CartStore = getCartStore()): CartState {
  return useSyncExternalStore(store.subscribe, store.getState);
}
