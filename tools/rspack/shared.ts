/**
 * Singletons every micro-frontend must share, so there is exactly one React and one
 * router instance on the page. The Rspack apps and the Vite remote both read this
 * object: if the two bundlers disagreed on a `requiredVersion`, the shell would load a
 * second React from the remote and hooks would break across the boundary.
 */
export const SHARED_SINGLETONS = {
  react: { singleton: true, requiredVersion: '^19.0.0' },
  'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
  'react-router-dom': { singleton: true, requiredVersion: '^7.0.0' },
} as const;
