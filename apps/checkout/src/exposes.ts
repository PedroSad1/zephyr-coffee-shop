import type { ExposedPaths, Implements } from '@coffee/contracts';
import type CheckoutPage from './app/CheckoutPage';

/**
 * The modules this remote exposes, checked against the shell's contract
 * (`RemoteModuleMap` in @coffee/contracts): a missing or extra entry, or a component
 * that needs props the shell does not pass, fails this app's typecheck.
 */
export const exposes = {
  './CheckoutPage': './src/app/CheckoutPage.tsx',
} as const satisfies ExposedPaths<'checkout'>;

export type ExposedModules = Implements<
  'checkout',
  {
    CheckoutPage: typeof CheckoutPage;
  }
>;
