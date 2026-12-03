import { useSyncExternalStore } from 'react';
import { REMOTE_FALLBACK_EVENT } from './remote-fallback';

/**
 * Which remotes the shell is running from their fallback version, as announced by the
 * Module Federation runtime plugin. Read by the version footer.
 */
let fallbacks: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

function update(next: ReadonlySet<string>) {
  fallbacks = next;
  listeners.forEach((listener) => listener());
}

export function recordFallback(remote: string): void {
  if (!fallbacks.has(remote)) update(new Set([...fallbacks, remote]));
}

/** Forgets every fallback (a reload does the same in the browser). */
export function clearFallbacks(): void {
  update(new Set());
}

window.addEventListener(REMOTE_FALLBACK_EVENT, (event) => {
  const { detail } = event as CustomEvent<{ remote: string }>;
  recordFallback(detail.remote);
});

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useFallbackRemotes(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => fallbacks);
}
