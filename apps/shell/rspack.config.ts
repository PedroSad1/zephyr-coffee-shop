import { createAppConfig } from '@coffee/rspack-config';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

export default createAppConfig({
  appDir: path.dirname(fileURLToPath(import.meta.url)),
  name: 'shell',
  port: 8100,
  // Local development entries only. On production builds Zephyr replaces them with
  // the deployed versions selected by "zephyr:dependencies" in package.json.
  remotes: {
    catalog: 'catalog@http://localhost:8101/mf-manifest.json',
    cart: 'cart@http://localhost:8102/mf-manifest.json',
    // Built with Vite (@module-federation/vite); the manifest tells the runtime its
    // entry is an ES module.
    reviews: 'reviews@http://localhost:8103/mf-manifest.json',
  },
});
