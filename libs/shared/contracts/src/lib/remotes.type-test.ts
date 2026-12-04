/**
 * Type tests for the remote contract: `tsc` (the `typecheck` target) fails if one of
 * the `@ts-expect-error` lines below stops being an error, i.e. if the contract stops
 * catching that mistake. Nothing here runs.
 */
import type { ComponentType } from 'react';
import type { ExposedPaths, RemoteModuleMap } from './remotes';

const Page: ComponentType = () => null;
const NeedsProduct = (props: { productId: string }) => props.productId;

// The exact modules the contract lists are accepted.
export const exact = {
  './CartPage': '',
  './CartRuntime': '',
} satisfies ExposedPaths<'cart'>;

// @ts-expect-error A module the contract lists is missing.
export const missing = { './CartPage': '' } satisfies ExposedPaths<'cart'>;

export const extra = {
  './CartPage': '',
  './CartRuntime': '',
  // @ts-expect-error A module the contract does not list is exposed.
  './CartDrawer': '',
} satisfies ExposedPaths<'cart'>;

// Components the shell can render without props are accepted.
export const components = {
  CartPage: Page,
  CartRuntime: Page,
} satisfies RemoteModuleMap['cart'];

export const needsProps = {
  // @ts-expect-error The shell renders modules without props.
  ProductReviews: NeedsProduct,
} satisfies RemoteModuleMap['reviews'];
