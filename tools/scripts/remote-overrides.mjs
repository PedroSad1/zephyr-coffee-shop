// Used by the preview workflow for the cross-version contract test: prints, as JSON,
// which remote origins production serves and the origin of this PR's build of each.
// The Playwright suite then runs against the production shell and answers every
// request to a production remote from this PR's build instead.
//
//   E2E_REMOTE_OVERRIDES=$(node tools/scripts/remote-overrides.mjs <zephyr-manifest.json URL> remotes-build.log)
//
// Prints `{}` when no remote production serves was rebuilt, and the job skips the test.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;
const DEPLOYED = /^\s*ZEPHYR\s+(https:\/\/\S+-ze\.zephyrcloud\.app)\s*$/;
// <user>-<build>-<app>-zephyr-…; Zephyr truncates the parts after the app name.
const APP = /^https:\/\/.*?-\d+-([a-z][a-z0-9-]*?)-zephyr-/;

/** App name → origin of each version the build log reports as deployed. */
export function deployedRemotes(log) {
  const deployed = {};
  for (const line of log.replace(ANSI, '').split('\n')) {
    const url = DEPLOYED.exec(line)?.[1];
    const app = url && APP.exec(url)?.[1];
    if (app) deployed[app] = url;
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
  const [manifestUrl, logFile] = process.argv.slice(2);
  if (!manifestUrl || !logFile) {
    console.error(
      'Usage: remote-overrides.mjs <zephyr-manifest.json URL> <build log>',
    );
    process.exit(1);
  }
  const response = await fetch(manifestUrl, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${manifestUrl}: HTTP ${response.status}`);
  const deployed = deployedRemotes(readFileSync(logFile, 'utf8'));
  console.log(JSON.stringify(remoteOverrides(await response.json(), deployed)));
}
