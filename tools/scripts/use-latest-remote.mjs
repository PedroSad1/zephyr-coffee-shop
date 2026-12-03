// Used by the Preview workflow: makes a pull request's shell load the PR's own build of
// a remote it changed (`<app>@*`, the newest upload) instead of the `main` tag.
//
//   node tools/scripts/use-latest-remote.mjs apps/shell/package.json cart
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const KEY = 'zephyr:dependencies';

/** Returns a copy of the shell's package.json with `app` resolved to its latest build. */
export function withLatestRemote(packageJson, app) {
  const dependencies = packageJson[KEY] ?? {};
  if (!(app in dependencies)) {
    throw new Error(`"${app}" is not a remote of ${packageJson.name}`);
  }
  return { ...packageJson, [KEY]: { ...dependencies, [app]: `${app}@*` } };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [file, app] = process.argv.slice(2);
  if (!file || !app) {
    console.error('Usage: use-latest-remote.mjs <package.json> <app>');
    process.exit(1);
  }
  const updated = withLatestRemote(JSON.parse(readFileSync(file, 'utf8')), app);
  writeFileSync(file, `${JSON.stringify(updated, null, 2)}\n`);
}
