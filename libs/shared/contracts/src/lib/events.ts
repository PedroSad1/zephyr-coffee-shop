import { validateEvent } from './schemas';
import type { ShopEventMap, ShopEventName } from './types';

const defaultTarget = (): EventTarget => window;

/** Dispatches a typed event. Defaults to `window`, which every micro-frontend shares. */
export function emit<K extends ShopEventName>(
  name: K,
  detail: ShopEventMap[K],
  target: EventTarget = defaultTarget(),
): void {
  target.dispatchEvent(new CustomEvent(name, { detail }));
}

/**
 * Subscribes to a typed event and returns an unsubscribe function.
 *
 * Payloads are checked against the event's schema before the handler sees them: the
 * sender may be a micro-frontend built from other code than this one. One that breaks
 * the contract is dropped with a warning, so a bad release of one remote cannot crash
 * another; fields the schema does not know are delivered as they are.
 */
export function subscribe<K extends ShopEventName>(
  name: K,
  handler: (detail: ShopEventMap[K]) => void,
  target: EventTarget = defaultTarget(),
): () => void {
  const listener = (event: Event) => {
    const result = validateEvent(name, (event as CustomEvent).detail);
    if (result.ok) {
      handler(result.value);
    } else {
      console.warn(
        `[contracts] Dropped a "${name}" event that breaks the contract:`,
        result.issues.join('; '),
      );
    }
  };
  target.addEventListener(name, listener);
  return () => target.removeEventListener(name, listener);
}
