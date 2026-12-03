import type { CartEventMap, CartEventName } from './types';

const defaultTarget = (): EventTarget => window;

/** Dispatches a typed event. Defaults to `window`, which every micro-frontend shares. */
export function emit<K extends CartEventName>(
  name: K,
  detail: CartEventMap[K],
  target: EventTarget = defaultTarget(),
): void {
  target.dispatchEvent(new CustomEvent(name, { detail }));
}

/** Subscribes to a typed event and returns an unsubscribe function. */
export function subscribe<K extends CartEventName>(
  name: K,
  handler: (detail: CartEventMap[K]) => void,
  target: EventTarget = defaultTarget(),
): () => void {
  const listener = (event: Event) => {
    handler((event as CustomEvent<CartEventMap[K]>).detail);
  };
  target.addEventListener(name, listener);
  return () => target.removeEventListener(name, listener);
}
