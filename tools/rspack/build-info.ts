import { execSync } from 'node:child_process';

/** Short commit of the build: CI's GITHUB_SHA, else the local checkout, else `dev`. */
function buildCommit(): string {
  const fromCi = process.env['GITHUB_SHA'];
  if (fromCi) return fromCi.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', {
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'dev';
  }
}

/**
 * The `__APP_BUILD__` value every app is compiled with, already JSON-encoded for a
 * define plugin (Rspack's DefinePlugin or Vite's `define`). Read at runtime by
 * currentAppVersion() in @coffee/contracts and shown in the shell footer.
 */
export function appBuildDefine(app: string): string {
  return JSON.stringify({
    app,
    commit: buildCommit(),
    builtAt: new Date().toISOString(),
  });
}
