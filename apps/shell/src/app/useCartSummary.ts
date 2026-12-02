import { emit, subscribe, type CartSummary } from '@coffee/contracts';
import { useEffect, useState } from 'react';

const EMPTY: CartSummary = { itemCount: 0, totalCents: 0 };

/**
 * Follows the cart summary announced by the cart micro-frontend. After subscribing it
 * sends `cart:sync-request`, because the cart may have announced its state before this
 * component mounted (remotes load lazily, so mount order is not guaranteed).
 */
export function useCartSummary(): CartSummary {
  const [summary, setSummary] = useState<CartSummary>(EMPTY);

  useEffect(() => {
    const unsubscribe = subscribe('cart:updated', setSummary);
    emit('cart:sync-request', {});
    return unsubscribe;
  }, []);

  return summary;
}
