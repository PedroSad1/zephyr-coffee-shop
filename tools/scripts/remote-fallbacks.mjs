// Used by CI before building the shell: prints, as JSON, the remoteEntry.js of every
// remote the production environment serves right now, and whether it is an ES module. The shell build reads it from
// REMOTE_FALLBACKS and falls back to those versions when a pinned remote fails to load.
//
//   REMOTE_FALLBACKS=$(node tools/scripts/remote-fallbacks.mjs <zephyr-manifest.json URL>)
//
// Best effort: if production cannot be read, it prints `{}` and the shell is built
// without fallbacks (its error boundaries still contain a failing remote).
import { pathToFileURL } from 'node:url';

/**
 * Remote name → `{ entry, type? }` from a Zephyr `zephyr-manifest.json`. `type` is
 * `module` for an ES-module remote (Vite), which the runtime loads with import().
 */
export function fallbacksFromManifest(manifest) {
  const fallbacks = {};
  for (const [name, dependency] of Object.entries(
    manifest.dependencies ?? {},
  )) {
    const url = dependency?.remote_entry_url;
    if (typeof url !== 'string' || !url.startsWith('https://')) continue;
    fallbacks[name] =
      dependency.library_type === 'module'
        ? { entry: url, type: 'module' }
        : { entry: url };
  }
  return fallbacks;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const url = process.argv[2];
  if (!url) {
    console.error('Usage: remote-fallbacks.mjs <zephyr-manifest.json URL>');
    process.exit(1);
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    console.log(JSON.stringify(fallbacksFromManifest(await response.json())));
  } catch (error) {
    console.error(`No fallbacks: could not read ${url} (${error.message})`);
    console.log('{}');
  }
}
