import type { ComponentType } from 'react';

type RemoteLoader = () => Promise<{ default: ComponentType }>;

/** Every federated module the shell renders, as lazy loaders (injectable for tests). */
export interface RemoteModules {
  CatalogPage: RemoteLoader;
  ProductPage: RemoteLoader;
  CartPage: RemoteLoader;
  CartRuntime: RemoteLoader;
  ProductReviews: RemoteLoader;
}
