import type { ExposedPaths, Implements } from '@coffee/contracts';
import type ProductReviews from './app/ProductReviews';

/**
 * The modules this remote exposes, checked against the shell's contract
 * (`RemoteModuleMap` in @coffee/contracts): a missing or extra entry, or a component
 * that needs props the shell does not pass, fails this app's typecheck.
 */
export const exposes = {
  './ProductReviews': './src/app/ProductReviews.tsx',
} as const satisfies ExposedPaths<'reviews'>;

export type ExposedModules = Implements<
  'reviews',
  {
    ProductReviews: typeof ProductReviews;
  }
>;
