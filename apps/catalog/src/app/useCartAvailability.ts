import { emit, subscribe } from '@coffee/contracts';
import { useEffect, useState } from 'react';

export interface CartAvailability {
  available: boolean;
  reason?: string;
}

/**
 * Tracks whether the cart micro-frontend is up. On mount it sends `cart:sync-request`:
 * a live cart answers with `cart:updated`, and the shell answers with `cart:unavailable`
 * if the cart remote failed to load — so the answer arrives even if the failure
 * happened before this component mounted.
 */
export function useCartAvailability(): CartAvailability {
  const [availability, setAvailability] = useState<CartAvailability>({
    available: true,
  });

  useEffect(() => {
    const stopUnavailable = subscribe('cart:unavailable', ({ reason }) =>
      setAvailability({ available: false, reason }),
    );
    const stopUpdated = subscribe('cart:updated', () =>
      setAvailability({ available: true }),
    );
    emit('cart:sync-request', {});
    return () => {
      stopUnavailable();
      stopUpdated();
    };
  }, []);

  return availability;
}
