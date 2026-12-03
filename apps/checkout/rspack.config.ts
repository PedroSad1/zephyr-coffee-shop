import { createAppConfig } from '@coffee/rspack-config';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

export default createAppConfig({
  appDir: path.dirname(fileURLToPath(import.meta.url)),
  name: 'checkout',
  port: 8104,
  exposes: {
    './CheckoutPage': './src/app/CheckoutPage.tsx',
  },
});
