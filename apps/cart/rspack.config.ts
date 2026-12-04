import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exposes } from './src/exposes';
import { createAppConfig } from '@coffee/rspack-config';

export default createAppConfig({
  appDir: path.dirname(fileURLToPath(import.meta.url)),
  name: 'cart',
  port: 8102,
  exposes,
});
