import type { ExposedPaths, Implements } from '@coffee/contracts';
import type CatalogPage from './app/CatalogPage';
import type ProductPage from './app/ProductPage';

/**
 * The modules this remote exposes, checked against the shell's contract
 * (`RemoteModuleMap` in @coffee/contracts): a missing or extra entry, or a component
 * that needs props the shell does not pass, fails this app's typecheck.
 */
export const exposes = {
  './CatalogPage': './src/app/CatalogPage.tsx',
  './ProductPage': './src/app/ProductPage.tsx',
} as const satisfies ExposedPaths<'catalog'>;

export type ExposedModules = Implements<
  'catalog',
  {
    CatalogPage: typeof CatalogPage;
    ProductPage: typeof ProductPage;
  }
>;
