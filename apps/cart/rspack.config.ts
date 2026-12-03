import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAppConfig } from '@coffee/rspack-config';

export default createAppConfig({
  appDir: path.dirname(fileURLToPath(import.meta.url)),
  name: 'cart',
  port: 8102,
  exposes: {
    './CartPage': './src/app/CartPage.tsx',
    './CartRuntime': './src/app/CartRuntime.tsx',
  },
});
