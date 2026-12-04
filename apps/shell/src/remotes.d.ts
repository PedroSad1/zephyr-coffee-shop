// Types for the federated modules, from the contract both sides are checked against
// (`RemoteModuleMap` in @coffee/contracts). Only these modules can be imported: a
// module a remote does not expose fails the shell's typecheck.

declare module 'catalog/CatalogPage' {
  import type { RemoteModuleMap } from '@coffee/contracts';
  const Module: RemoteModuleMap['catalog']['CatalogPage'];
  export default Module;
}
declare module 'catalog/ProductPage' {
  import type { RemoteModuleMap } from '@coffee/contracts';
  const Module: RemoteModuleMap['catalog']['ProductPage'];
  export default Module;
}
declare module 'cart/CartPage' {
  import type { RemoteModuleMap } from '@coffee/contracts';
  const Module: RemoteModuleMap['cart']['CartPage'];
  export default Module;
}
declare module 'cart/CartRuntime' {
  import type { RemoteModuleMap } from '@coffee/contracts';
  const Module: RemoteModuleMap['cart']['CartRuntime'];
  export default Module;
}
declare module 'checkout/CheckoutPage' {
  import type { RemoteModuleMap } from '@coffee/contracts';
  const Module: RemoteModuleMap['checkout']['CheckoutPage'];
  export default Module;
}
declare module 'reviews/ProductReviews' {
  import type { RemoteModuleMap } from '@coffee/contracts';
  const Module: RemoteModuleMap['reviews']['ProductReviews'];
  export default Module;
}
