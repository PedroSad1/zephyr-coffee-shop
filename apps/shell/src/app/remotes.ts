import type { RemoteLoader } from './Remote';

/** Every federated module the shell renders, as lazy loaders (injectable for tests). */
export interface RemoteModules {
  CatalogPage: RemoteLoader;
  ProductPage: RemoteLoader;
  CartPage: RemoteLoader;
  CartRuntime: RemoteLoader;
  ProductReviews: RemoteLoader;
  CheckoutPage: RemoteLoader;
}
