// Public API of @coffee/contracts: the only thing micro-frontends may share besides
// the UI kit and the product data. Every name here is a cross-deployment contract —
// remotes built months apart must still agree on it — so additions are fine and
// renames or removals are breaking changes.
export type {
  AppEventMap,
  AppVersion,
  CartEventMap,
  CartLine,
  CartSummary,
  CheckoutEventMap,
  CompletedOrder,
  Product,
  Roast,
  ShopEventMap,
  ShopEventName,
} from './lib/types';
export type {
  ExposedPaths,
  Implements,
  RemoteModuleMap,
  RemoteName,
} from './lib/remotes';
export { CART_QUANTITY_MAX, CART_QUANTITY_MIN } from './lib/types';
export { emit, subscribe } from './lib/events';
export { announceVersion, currentAppVersion } from './lib/versions';
