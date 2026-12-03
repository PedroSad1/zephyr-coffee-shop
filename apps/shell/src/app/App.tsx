import { announceVersion, currentAppVersion } from '@coffee/contracts';
import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useReportCartUnavailable } from './cart-availability';
import { Header } from './Header';
import { NotFoundPage } from './NotFoundPage';
import { usePreloadOnIntent } from './preload';
import { Remote } from './Remote';
import { UpdateBanner } from './UpdateBanner';
import type { RemoteModules } from './remotes';
import { VersionFooter } from './VersionFooter';

export interface AppProps {
  /** Loaders for the federated modules; injected so tests can simulate remotes. */
  remotes: RemoteModules;
}

export function App({ remotes }: AppProps) {
  const onCartRuntimeError = useReportCartUnavailable();
  // Hovering or focusing a link starts loading the remotes of its route.
  const preloadOnIntent = usePreloadOnIntent(remotes);
  useEffect(() => announceVersion(currentAppVersion()), []);

  return (
    <div className="min-h-screen" {...preloadOnIntent}>
      {/* Headless: owns cart state and answers cart events on every route. */}
      <Remote
        name="Cart runtime"
        load={remotes.CartRuntime}
        silent
        onError={onCartRuntimeError}
      />
      <Header />
      <UpdateBanner />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {/*
          Keys: route elements share the same component type, so without them React
          would reuse the previous route's Remote (and its loaded module) on navigation.
        */}
        <Routes>
          <Route
            path="/"
            element={
              <Remote key="catalog" name="Catalog" load={remotes.CatalogPage} />
            }
          />
          <Route
            path="/product/:id"
            element={
              <>
                <Remote
                  key="product"
                  name="Catalog"
                  load={remotes.ProductPage}
                />
                {/* A second remote, built with Vite, on the same page. */}
                <Remote name="Reviews" load={remotes.ProductReviews} />
              </>
            }
          />
          <Route
            path="/cart"
            element={<Remote key="cart" name="Cart" load={remotes.CartPage} />}
          />
          <Route
            path="/checkout"
            element={
              <Remote
                key="checkout"
                name="Checkout"
                load={remotes.CheckoutPage}
              />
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
