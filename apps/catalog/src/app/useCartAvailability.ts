import { emit, subscribe } from '@coffee/contracts';
import { useEffect, useState } from 'react';

export type CartStatus = 'connecting' | 'available' | 'unavailable';

/**
 * Tracks whether the cart micro-frontend can take items. It starts as `connecting`:
 * until the cart runtime has answered, a `cart:add` could reach no listener and the
 * click would be lost. On mount it sends `cart:sync-request`: a live cart answers with
 * `cart:updated`, and the shell answers with `cart:unavailable` if the cart remote
 * failed to load — so the answer arrives even if either happened before this mounted.
 */
export function useCartAvailability(): CartStatus {
  const [status, setStatus] = useState<CartStatus>('connecting');

  useEffect(() => {
    const stopUnavailable = subscribe('cart:unavailable', () =>
      setStatus('unavailable'),
    );
    const stopUpdated = subscribe('cart:updated', () => setStatus('available'));
    emit('cart:sync-request', {});
    return () => {
      stopUnavailable();
      stopUpdated();
    };
  }, []);

  return status;
}
