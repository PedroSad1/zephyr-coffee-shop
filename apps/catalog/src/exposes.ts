import type { ExposedPaths } from '@coffee/contracts';

/**
 * The modules this remote exposes, checked against the shell's contract
 * (`RemoteModuleMap` in @coffee/contracts): a missing or extra entry fails this app's
 * typecheck. exposes.spec.ts loads each file and checks that it serves the component
 * the contract describes.
 */
export const exposes = {
  './CatalogPage': './src/app/CatalogPage.tsx',
  './ProductPage': './src/app/ProductPage.tsx',
} as const satisfies ExposedPaths<'catalog'>;
