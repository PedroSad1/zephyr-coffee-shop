import { useSyncExternalStore } from 'react';
import { cartReducer, type CartAction, type CartState } from './cart-state';
import { loadCart, saveCart } from './cart-storage';

export interface CartStore {
  getState(): CartState;
  dispatch(action: CartAction): void;
  subscribe(listener: () => void): () => void;
}

/** A minimal external store: the cart remote's single source of truth, persisted on every change. */
export function createCartStore(storage: Storage): CartStore {
  let state = loadCart(storage);
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    dispatch(action) {
      state = cartReducer(state, action);
      saveCart(storage, state);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

let defaultStore: CartStore | undefined;

/**
 * The store shared by everything the cart remote exposes (CartRuntime, CartPage).
 * Created lazily so importing this module has no side effects.
 */
export function getCartStore(): CartStore {
  defaultStore ??= createCartStore(window.localStorage);
  return defaultStore;
}

export function useCartState(store: CartStore = getCartStore()): CartState {
  return useSyncExternalStore(store.subscribe, store.getState);
}
