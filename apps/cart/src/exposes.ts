import type { ExposedPaths, Implements } from '@coffee/contracts';
import type CartPage from './app/CartPage';
import type CartRuntime from './app/CartRuntime';

/**
 * The modules this remote exposes, checked against the shell's contract
 * (`RemoteModuleMap` in @coffee/contracts): a missing or extra entry, or a component
 * that needs props the shell does not pass, fails this app's typecheck.
 */
export const exposes = {
  './CartPage': './src/app/CartPage.tsx',
  './CartRuntime': './src/app/CartRuntime.tsx',
} as const satisfies ExposedPaths<'cart'>;

export type ExposedModules = Implements<
  'cart',
  {
    CartPage: typeof CartPage;
    CartRuntime: typeof CartRuntime;
  }
>;
