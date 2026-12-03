import { emit, subscribe, type CartLine } from '@coffee/contracts';
import { useEffect, useState } from 'react';

export type CartContents =
  | { status: 'connecting' }
  | { status: 'unavailable' }
  /** The cart answered with totals only: a version built before `lines` existed. */
  | { status: 'unsupported' }
  | { status: 'ready'; lines: CartLine[] };

/**
 * The cart's lines, read through the event contract: the checkout never touches the
 * cart's storage. Asks with `cart:sync-request` on mount, so it works whether the cart
 * runtime loaded before or after this page.
 */
export function useCartContents(): CartContents {
  const [contents, setContents] = useState<CartContents>({
    status: 'connecting',
  });

  useEffect(() => {
    const stopUpdated = subscribe('cart:updated', ({ lines }) =>
      setContents(
        lines ? { status: 'ready', lines } : { status: 'unsupported' },
      ),
    );
    const stopUnavailable = subscribe('cart:unavailable', () =>
      setContents({ status: 'unavailable' }),
    );
    emit('cart:sync-request', {});
    return () => {
      stopUpdated();
      stopUnavailable();
    };
  }, []);

  return contents;
}
