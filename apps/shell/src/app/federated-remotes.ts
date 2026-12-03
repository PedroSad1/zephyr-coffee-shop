import type { RemoteModules } from './remotes';

/**
 * Real loaders. `catalog`, `cart`, `reviews` and `checkout` are Module Federation remotes declared in
 * rspack.config.ts; Zephyr resolves them to deployed versions at build time.
 */
export const federatedRemotes: RemoteModules = {
  CatalogPage: () => import('catalog/CatalogPage'),
  ProductPage: () => import('catalog/ProductPage'),
  CartPage: () => import('cart/CartPage'),
  CartRuntime: () => import('cart/CartRuntime'),
  ProductReviews: () => import('reviews/ProductReviews'),
  CheckoutPage: () => import('checkout/CheckoutPage'),
};
