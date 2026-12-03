import {
  announceVersion,
  currentAppVersion,
  emit,
  subscribe,
} from '@coffee/contracts';
import { useEffect } from 'react';
import { selectSummary } from './cart-state';
import { getCartStore, type CartStore } from './cart-store';

export interface CartRuntimeProps {
  store?: CartStore;
}

/**
 * Headless bridge between the event bus and the cart store. The shell mounts it at
 * startup so "add to cart" and the header counter work on every route, without the
 * shell knowing anything about how the cart is stored.
 */
export default function CartRuntime({
  store = getCartStore(),
}: CartRuntimeProps) {
  useEffect(() => {
    const announce = () =>
      emit('cart:updated', selectSummary(store.getState()));

    const stopStore = store.subscribe(announce);
    const stopAdd = subscribe('cart:add', (line) =>
      store.dispatch({ type: 'add', line }),
    );
    const stopSync = subscribe('cart:sync-request', announce);
    // The checkout owns placing the order; the cart owns its own contents.
    const stopCompleted = subscribe('checkout:completed', () =>
      store.dispatch({ type: 'clear' }),
    );
    announce();

    return () => {
      stopStore();
      stopAdd();
      stopSync();
      stopCompleted();
    };
  }, [store]);

  // Lets the shell show which cart build is live.
  useEffect(() => announceVersion(currentAppVersion()), []);

  return null;
}
