import { createAppConfig } from '@coffee/rspack-config';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

export default createAppConfig({
  appDir: path.dirname(fileURLToPath(import.meta.url)),
  name: 'catalog',
  port: 8101,
  exposes: {
    './CatalogPage': './src/app/CatalogPage.tsx',
    './ProductPage': './src/app/ProductPage.tsx',
  },
});
