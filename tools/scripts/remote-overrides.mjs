// Used by the preview workflow for the cross-version contract test: prints, as JSON,
// which remote origins production serves and the origin of this PR's build of each.
// The Playwright suite then runs against the production shell and answers every
// request to a production remote from this PR's build instead.
//
//   E2E_REMOTE_OVERRIDES=$(node tools/scripts/remote-overrides.mjs <zephyr-manifest.json URL> apps)
//
// Prints `{}` when no remote production serves was rebuilt, and the job skips the test.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * App name → origin of the version each app deployed in this run, from the
 * `zephyr-deployment.json` a deploying build writes next to the app
 * (tools/rspack/deploy.ts).
 */
export function deployedRemotes(appsDir) {
  const deployed = {};
  for (const entry of readdirSync(appsDir, { withFileTypes: true })) {
    const file = path.join(appsDir, entry.name, 'zephyr-deployment.json');
    if (!entry.isDirectory() || !existsSync(file)) continue;
    const { app, url } = JSON.parse(readFileSync(file, 'utf8'));
    deployed[app] = new URL(url).origin;
  }
  return deployed;
}

/** Origin production serves → origin this build deployed, for remotes in both. */
export function remoteOverrides(manifest, deployed) {
  const overrides = {};
  for (const [name, dependency] of Object.entries(
    manifest.dependencies ?? {},
  )) {
    const url = dependency?.remote_entry_url;
    if (typeof url !== 'string' || !deployed[name]) continue;
    overrides[new URL(url).origin] = deployed[name];
  }
  return overrides;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [manifestUrl, appsDir] = process.argv.slice(2);
  if (!manifestUrl || !appsDir) {
    console.error(
      'Usage: remote-overrides.mjs <zephyr-manifest.json URL> <apps directory>',
    );
    process.exit(1);
  }
  const response = await fetch(manifestUrl, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${manifestUrl}: HTTP ${response.status}`);
  const deployed = deployedRemotes(appsDir);
  console.log(JSON.stringify(remoteOverrides(await response.json(), deployed)));
}
