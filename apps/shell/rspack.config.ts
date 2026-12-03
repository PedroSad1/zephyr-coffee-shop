import { createAppConfig } from '@coffee/rspack-config';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.dirname(fileURLToPath(import.meta.url));

/** Local development entries, one per remote. */
const DEV_REMOTES = {
  catalog: 'http://localhost:8101',
  cart: 'http://localhost:8102',
  checkout: 'http://localhost:8104',
  // Built with Vite (@module-federation/vite); the manifest tells the runtime its
  // entry is an ES module.
  reviews: 'http://localhost:8103',
};

/**
 * Fallback version of each remote, used when the pinned one fails to load
 * (see src/app/remote-fallback.ts). CI sets REMOTE_FALLBACKS to the versions
 * production serves at build time (tools/scripts/remote-fallbacks.mjs). In
 * development each remote falls back from its manifest to its remoteEntry.js, so
 * the fallback path can be exercised locally (apps/shell-e2e/src/fallback.spec.ts).
 */
function remoteFallbacks(isDev: boolean): Record<string, string> {
  const fromEnv = process.env['REMOTE_FALLBACKS'];
  if (fromEnv) return parseFallbacks(fromEnv);
  if (!isDev) return {};
  return Object.fromEntries(
    Object.entries(DEV_REMOTES)
      // A Vite remote's entry is an ES module, which only its manifest declares.
      .filter(([name]) => name !== 'reviews')
      .map(([name, origin]) => [name, `${origin}/remoteEntry.js`]),
  );
}

function parseFallbacks(json: string): Record<string, string> {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('REMOTE_FALLBACKS must be a JSON object');
  }
  for (const [name, url] of Object.entries(parsed)) {
    if (typeof url !== 'string' || !url.startsWith('https://')) {
      throw new Error(`REMOTE_FALLBACKS.${name} must be an https URL`);
    }
  }
  return parsed as Record<string, string>;
}

export default createAppConfig({
  appDir,
  name: 'shell',
  port: 8100,
  // Local development entries only. On production builds Zephyr replaces them with
  // the deployed versions selected by "zephyr:dependencies" in package.json.
  remotes: Object.fromEntries(
    Object.entries(DEV_REMOTES).map(([name, origin]) => [
      name,
      `${name}@${origin}/mf-manifest.json`,
    ]),
  ),
  runtimePlugins: ({ isDev }) => [
    [
      path.resolve(appDir, 'src/remote-fallback-runtime-plugin.ts'),
      { fallbacks: remoteFallbacks(isDev) },
    ],
  ],
});
