import type { ModuleFederationRuntimePlugin } from '@module-federation/enhanced/runtime';

/**
 * DOM event the runtime plugin dispatches on `window` when a remote is running its
 * fallback version. A DOM event and not a React store: runtime plugins run before
 * Module Federation has shared React, so this module must not import it.
 */
export const REMOTE_FALLBACK_EVENT = 'shell:remote-fallback';

export function announceFallback(remote: string): void {
  window.dispatchEvent(
    new CustomEvent(REMOTE_FALLBACK_EVENT, { detail: { remote } }),
  );
}

/** Remote name → the `remoteEntry.js` URL of the version to use if that remote fails. */
export type RemoteFallbacks = Readonly<Record<string, string>>;

const SUFFIX = '__fallback';

/**
 * Module Federation runtime plugin: when loading a module from a remote fails (its
 * host is down, the version was removed, a chunk 404s), it loads the same module from
 * the fallback version of that remote instead. The shell's error boundary only sees
 * the failure if the fallback fails too.
 *
 * The fallback is registered as a second remote (`cart__fallback`) that reads the
 * same container global (`cart`), so the failed remote's state is never reused.
 */
export function createRemoteFallbackPlugin(
  fallbacks: RemoteFallbacks,
  onFallback: (remote: string, entry: string) => void,
): ModuleFederationRuntimePlugin {
  const registered = new Set<string>();

  return {
    name: 'remote-fallback',
    async errorLoadRemote({ id, from, lifecycle, remote, origin }) {
      // `afterResolve` is a failed manifest fetch; the same failure reaches `onLoad`
      // afterwards, where a whole module can be returned in its place.
      if (lifecycle !== 'onLoad' || !remote) return undefined;
      const name = remote.name;
      const entry = fallbacks[name];
      if (!entry || name.endsWith(SUFFIX) || entry === remote.entry) {
        return undefined;
      }

      const fallbackName = `${name}${SUFFIX}`;
      if (!registered.has(name)) {
        origin.registerRemotes([
          { name: fallbackName, entry, entryGlobalName: name },
        ]);
        registered.add(name);
      }
      // The bundler's container reference expects a factory (it calls it itself);
      // runtime `loadRemote()` callers expect the module.
      const module = await origin.loadRemote(
        fallbackName + id.slice(name.length),
        from === 'build' ? { loadFactory: false, from } : undefined,
      );
      onFallback(name, entry);
      return module;
    },
  };
}
