import { emit, subscribe } from '@coffee/contracts';
import { useEffect, useState } from 'react';

export type CartStatus = 'connecting' | 'available' | 'unavailable';

export interface CartAvailability {
  status: CartStatus;
  reason?: string;
}

/**
 * Tracks whether the cart micro-frontend can take items. It starts as `connecting`:
 * until the cart runtime has answered, a `cart:add` could reach no listener and the
 * click would be lost. On mount it sends `cart:sync-request`: a live cart answers with
 * `cart:updated`, and the shell answers with `cart:unavailable` if the cart remote
 * failed to load — so the answer arrives even if either happened before this mounted.
 */
export function useCartAvailability(): CartAvailability {
  const [availability, setAvailability] = useState<CartAvailability>({
    status: 'connecting',
  });

  useEffect(() => {
    const stopUnavailable = subscribe('cart:unavailable', ({ reason }) =>
      setAvailability({ status: 'unavailable', reason }),
    );
    const stopUpdated = subscribe('cart:updated', () =>
      setAvailability({ status: 'available' }),
    );
    emit('cart:sync-request', {});
    return () => {
      stopUnavailable();
      stopUpdated();
    };
  }, []);

  return availability;
}
