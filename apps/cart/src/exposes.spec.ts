import type { RemoteModuleMap } from '@coffee/contracts';
import CartPage from './app/CartPage';
import CartRuntime from './app/CartRuntime';
import { exposes } from './exposes';

/**
 * What each exposed module must export by default, typed against the shell's
 * contract: a component that starts to require a prop fails this app's typecheck.
 */
const components = { CartPage, CartRuntime } satisfies RemoteModuleMap['cart'];

describe('exposes', () => {
  // The paths are plain strings to the bundler, so only loading them proves that each
  // module serves the component the contract describes (not, say, a sibling file).
  // They are relative to the app's root, which is also Vite's root here.
  it.each(Object.entries(exposes))(
    '%s serves its component',
    async (key, file) => {
      const name = key.slice('./'.length) as keyof typeof components;
      const module: { default: unknown } = await import(
        /* @vite-ignore */ file.replace(/^\.\//, '/')
      );
      expect(module.default).toBe(components[name]);
    },
  );
});
