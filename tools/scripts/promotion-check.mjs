// Run after promoting a release candidate in the Zephyr dashboard: checks that the
// environment URL serves that candidate, the same shell build and the same remote
// versions, and keeps checking until it does or the time runs out.
//
//   node tools/scripts/promotion-check.mjs <candidate shell URL> <environment URL> [seconds]
//
// Why it exists: an environment change is recorded in Zephyr before its URL serves
// it, and its remote versions are kept apart from its shell version, so "Publish
// changes" alone does not prove what users get (docs/deployment.md).
import { pathToFileURL } from 'node:url';

/** Remote name → remoteEntry.js URL, from a Zephyr `zephyr-manifest.json`. */
function remoteEntries(manifest) {
  return Object.fromEntries(
    Object.entries(manifest?.dependencies ?? {}).map(([name, dependency]) => [
      name,
      dependency?.remote_entry_url ?? null,
    ]),
  );
}

/** "build 75" for a Zephyr version URL, else the URL itself. */
function describe(name, url) {
  const build = new RegExp(`^https://[^/]*?-(\\d+)-${name}-`).exec(url ?? '');
  return build ? `build ${build[1]}` : url;
}

/**
 * What differs between the release candidate and what the environment serves.
 * Each release is `{ shell, manifest }`: `shell` is the build identity from
 * `version.json` (null where there is none), `manifest` its `zephyr-manifest.json`.
 * Shell builds made before version.json existed are compared by remotes only.
 */
export function releaseDifferences(candidate, served) {
  const differences = [];

  if (candidate.shell !== null && candidate.shell !== served.shell) {
    differences.push(
      served.shell === null
        ? `shell: the environment serves no version.json, the candidate is "${candidate.shell}"`
        : `shell: the environment serves "${served.shell}", the candidate is "${candidate.shell}"`,
    );
  }

  const pinned = remoteEntries(candidate.manifest);
  const loaded = remoteEntries(served.manifest);
  for (const name of new Set([
    ...Object.keys(pinned),
    ...Object.keys(loaded),
  ])) {
    const want = pinned[name];
    const got = loaded[name];
    if (want === got) continue;
    if (got === undefined) {
      differences.push(
        `${name}: the candidate pins ${describe(name, want)}, the environment does not load it`,
      );
    } else if (want === undefined) {
      differences.push(
        `${name}: the environment loads ${describe(name, got)}, the candidate does not pin it`,
      );
    } else {
      differences.push(
        `${name}: the environment loads ${describe(name, got)}, the candidate pins ${describe(name, want)}`,
      );
    }
  }

  return differences;
}

/** `{ shell, manifest }` as the given shell URL serves them now, bypassing caches. */
async function readRelease(origin) {
  const get = (path) =>
    fetch(`${origin}${path}?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'cache-control': 'no-cache' },
      signal: AbortSignal.timeout(15_000),
    });

  const manifestResponse = await get('/zephyr-manifest.json');
  if (!manifestResponse.ok) {
    throw new Error(
      `${origin}/zephyr-manifest.json: HTTP ${manifestResponse.status}`,
    );
  }
  const versionResponse = await get('/version.json');
  const shell = versionResponse.ok
    ? (await versionResponse.text()).trim()
    : null;
  return { shell, manifest: await manifestResponse.json() };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [candidateUrl, environmentUrl, seconds = '600'] = process.argv.slice(2);
  if (!candidateUrl || !environmentUrl) {
    console.error(
      'Usage: promotion-check.mjs <candidate shell URL> <environment URL> [seconds]',
    );
    process.exit(2);
  }
  const origin = (url) => new URL(url).origin;
  const deadline = Date.now() + Number(seconds) * 1000;

  const candidate = await readRelease(origin(candidateUrl));
  if (candidate.shell === null) {
    console.log(
      'The candidate has no version.json (built before it existed): comparing remotes only.',
    );
  }

  for (;;) {
    let differences;
    try {
      differences = releaseDifferences(
        candidate,
        await readRelease(origin(environmentUrl)),
      );
    } catch (error) {
      differences = [`could not read the environment: ${error.message}`];
    }

    if (differences.length === 0) {
      console.log(`${environmentUrl} serves the candidate ${candidateUrl}.`);
      process.exit(0);
    }
    if (Date.now() >= deadline) {
      console.error(
        `${environmentUrl} does not serve the candidate after ${seconds}s:`,
      );
      for (const difference of differences) console.error(`  - ${difference}`);
      process.exit(1);
    }
    console.log(`Not yet: ${differences.join('; ')}`);
    const wait = Math.min(20_000, Math.max(0, deadline - Date.now()));
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}
