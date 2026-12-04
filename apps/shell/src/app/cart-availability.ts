import { emit, subscribe } from '@coffee/contracts';
import { useCallback, useEffect, useState } from 'react';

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

/**
 * Returns the `onError` handler for the cart runtime remote. Once it fails, the shell
 * answers for the cart until it unmounts.
 */
export function useReportCartUnavailable(): (error: unknown) => void {
  const [reason, setReason] = useState<string | null>(null);
  useEffect(
    () => (reason === null ? undefined : reportCartUnavailable(reason)),
    [reason],
  );
  // A loader can reject with anything; the event's reason must be a string.
  return useCallback(
    (error: unknown) =>
      setReason(error instanceof Error ? error.message : String(error)),
    [],
  );
}
