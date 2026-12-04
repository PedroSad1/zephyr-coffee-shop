import type { ComponentType } from 'react';

/**
 * Every module a remote exposes, and the props the shell renders it with (none: each
 * module reads what it needs from the URL and the event contract).
 *
 * Both sides are checked against this one declaration. The shell imports only these
 * modules, typed from here (apps/shell/src/remotes.d.ts). Each remote lists its
 * `exposes` in `src/exposes.ts` with `ExposedPaths`, so a missing or extra module
 * fails its typecheck, and checks its components with `Implements`, so a component
 * that starts to require a prop fails too.
 *
 * Generated federation types (`dts`) would need every remote built and served before
 * the shell can typecheck, and would still say nothing about what an older deployed
 * remote accepts; an explicit contract does, and changes to it show up in review.
 */
export interface RemoteModuleMap {
  catalog: { CatalogPage: ComponentType; ProductPage: ComponentType };
  cart: { CartPage: ComponentType; CartRuntime: ComponentType };
  checkout: { CheckoutPage: ComponentType };
  reviews: { ProductReviews: ComponentType };
}

export type RemoteName = keyof RemoteModuleMap;

/** A remote's `exposes` option: exactly one `./Module` entry per module it exposes. */
export type ExposedPaths<Remote extends RemoteName> = {
  readonly [
    Module in keyof RemoteModuleMap[Remote] & string as `./${Module}`
  ]: string;
};

/**
 * Compiles only when `Modules` (the remote's components, by module name) can be
 * rendered the way the shell renders them.
 */
export type Implements<
  Remote extends RemoteName,
  Modules extends RemoteModuleMap[Remote],
> = Modules;
