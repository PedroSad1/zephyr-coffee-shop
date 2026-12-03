import { emit, subscribe } from '@coffee/contracts';

/**
 * Announces that the cart remote failed to load and keeps answering
 * `cart:sync-request` with `cart:unavailable`, so micro-frontends that mount later
 * also learn about it. Returns a function that stops answering.
 */
export function reportCartUnavailable(reason: string): () => void {
  const announce = () => emit('cart:unavailable', { reason });
  const stop = subscribe('cart:sync-request', announce);
  announce();
  return stop;
}
