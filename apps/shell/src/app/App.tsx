import { announceVersion, currentAppVersion } from '@coffee/contracts';
import { useCallback, useEffect, useRef } from 'react';
import { Route, Routes } from 'react-router-dom';
import { reportCartUnavailable } from './cart-availability';
import { Header } from './Header';
import { NotFoundPage } from './NotFoundPage';
import { RemoteBoundary } from './RemoteBoundary';
import type { RemoteModules } from './remotes';
import { RemoteSlot } from './RemoteSlot';
import { VersionFooter } from './VersionFooter';

export interface AppProps {
  /** Loaders for the federated modules; injected so tests can simulate remotes. */
  remotes: RemoteModules;
}

export function App({ remotes }: AppProps) {
  const stopReporting = useRef<(() => void) | null>(null);
  const onCartRuntimeError = useCallback((error: Error) => {
    stopReporting.current?.();
    stopReporting.current = reportCartUnavailable(error.message);
  }, []);
  useEffect(() => () => stopReporting.current?.(), []);
  useEffect(() => announceVersion(currentAppVersion()), []);

  return (
    <div className="min-h-screen">
      {/* Headless: owns cart state and answers cart events on every route. */}
      <RemoteBoundary name="Cart runtime" silent onError={onCartRuntimeError}>
        <RemoteSlot load={remotes.CartRuntime} />
      </RemoteBoundary>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {/*
          Each route's boundary has its own key: route elements share the same component
          types, so without keys React would reuse the previous route's RemoteSlot (and
          its already-loaded remote) when navigating.
        */}
        <Routes>
          <Route
            path="/"
            element={
              <RemoteBoundary key="catalog-page" name="Catalog">
                <RemoteSlot load={remotes.CatalogPage} />
              </RemoteBoundary>
            }
          />
          <Route
            path="/product/:id"
            element={
              <>
                <RemoteBoundary key="product-page" name="Catalog">
                  <RemoteSlot load={remotes.ProductPage} />
                </RemoteBoundary>
                {/* A second remote, built with Vite, on the same page. */}
                <RemoteBoundary key="product-reviews" name="Reviews">
                  <RemoteSlot load={remotes.ProductReviews} />
                </RemoteBoundary>
              </>
            }
          />
          <Route
            path="/cart"
            element={
              <RemoteBoundary key="cart-page" name="Cart">
                <RemoteSlot load={remotes.CartPage} />
              </RemoteBoundary>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        <VersionFooter />
      </footer>
    </div>
  );
}

export default App;
