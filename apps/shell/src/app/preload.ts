import { useCallback, useRef, type SyntheticEvent } from 'react';
import { matchPath } from 'react-router-dom';
import type { RemoteLoader } from './Remote';
import type { RemoteModules } from './remotes';

/**
 * The remote modules each route renders. Mirrors the routes in App.tsx; a route that
 * is missing here only loses its preload, nothing breaks.
 */
export function remotesForPath(
  pathname: string,
  remotes: RemoteModules,
): RemoteLoader[] {
  const routes: [pattern: string, loaders: RemoteLoader[]][] = [
    ['/', [remotes.CatalogPage]],
    ['/product/:id', [remotes.ProductPage, remotes.ProductReviews]],
    ['/cart', [remotes.CartPage]],
    ['/checkout', [remotes.CheckoutPage]],
  ];
  return routes.find(([pattern]) => matchPath(pattern, pathname))?.[1] ?? [];
}

/**
 * Event handlers for a container: when the pointer reaches an internal link, or
 * keyboard focus does, the remotes of that link's route start loading. By the time
 * the click lands, their chunks are usually in the browser, and the route's own
 * `import()` resolves from the same module cache.
 */
export function usePreloadOnIntent(remotes: RemoteModules) {
  const preloaded = useRef(new Set<string>());

  const preload = useCallback(
    (event: SyntheticEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (preloaded.current.has(url.pathname)) return;
      preloaded.current.add(url.pathname);
      for (const load of remotesForPath(url.pathname, remotes)) {
        // A failure is reported by the route's own load, inside its error boundary.
        load().catch(() => undefined);
      }
    },
    [remotes],
  );

  return { onPointerOver: preload, onFocus: preload };
}
