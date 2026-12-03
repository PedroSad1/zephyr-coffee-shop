// Types for federated modules. Every exposed module's default export is a React component.
declare module 'catalog/*' {
  import type { ComponentType } from 'react';
  const Component: ComponentType;
  export default Component;
}
declare module 'reviews/*' {
  import type { ComponentType } from 'react';
  const Component: ComponentType;
  export default Component;
}
declare module 'cart/*' {
  import type { ComponentType } from 'react';
  const Component: ComponentType;
  export default Component;
}
declare module 'checkout/*' {
  import type { ComponentType } from 'react';
  const Component: ComponentType;
  export default Component;
}
