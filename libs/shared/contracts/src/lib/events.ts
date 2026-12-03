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

/** Subscribes to a typed event and returns an unsubscribe function. */
export function subscribe<K extends ShopEventName>(
  name: K,
  handler: (detail: ShopEventMap[K]) => void,
  target: EventTarget = defaultTarget(),
): () => void {
  const listener = (event: Event) => {
    handler((event as CustomEvent<ShopEventMap[K]>).detail);
  };
  target.addEventListener(name, listener);
  return () => target.removeEventListener(name, listener);
}
